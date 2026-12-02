// Solana (server only): reads the connected wallet's token accounts and builds the transactions that burn what's
// left in dead ones and close them, giving the rent deposit back to the owner. The server never signs: the owner
// is a placeholder signer here, and the wallet signs and sends in the browser.
import { SOLANA_RPC_URL } from '$app/env/private';
import {
	address,
	appendTransactionMessageInstructions,
	compileTransaction,
	createNoopSigner,
	createSolanaRpc,
	createTransactionMessage,
	getBase64Encoder,
	getBase64EncodedWireTransaction,
	getTransactionDecoder,
	isFullySignedTransaction,
	isTransactionMessageWithinSizeLimit,
	pipe,
	setTransactionMessageFeePayerSigner,
	setTransactionMessageLifetimeUsingBlockhash,
	signature
} from '@solana/kit';
import { getSetComputeUnitLimitInstruction, getSetComputeUnitPriceInstruction } from '@solana-program/compute-budget';
import { getBurnInstruction, getCloseAccountInstruction, TOKEN_PROGRAM_ADDRESS } from '@solana-program/token';
import {
	getBurnInstruction as getBurnInstruction2022,
	getCloseAccountInstruction as getCloseAccountInstruction2022,
	TOKEN_2022_PROGRAM_ADDRESS
} from '@solana-program/token-2022';

const rpc = createSolanaRpc(SOLANA_RPC_URL);

/** Accounts per transaction at most; the size limit usually stops it earlier */
const MAX_PER_TX = 12;
/** Compute units per account (burn + close, Token-2022 included) and a small priority fee so it lands */
const UNITS_PER_ACCOUNT = 20_000;
const MICRO_LAMPORTS_PER_UNIT = 20_000n;

/**
 * @typedef {object} TokenAccount
 * @property {string} address
 * @property {string} mint
 * @property {string} program
 * @property {string} amountRaw
 * @property {number} lamports
 * @property {'frozen' | 'close_authority' | 'withheld_fees' | 'native' | null} blocked
 */

/** @param {string} owner @returns {Promise<TokenAccount[]>} */
async function tokenAccounts(owner) {
	const programs = [TOKEN_PROGRAM_ADDRESS, TOKEN_2022_PROGRAM_ADDRESS];
	const lists = await Promise.all(
		programs.map((programId) =>
			rpc.getTokenAccountsByOwner(address(owner), { programId }, { encoding: 'jsonParsed', commitment: 'confirmed' }).send()
		)
	);
	return lists.flatMap((list, i) =>
		list.value.map(({ pubkey, account }) => {
			/** @type {any} */
			const info = account.data.parsed.info;
			const withheld = (info.extensions ?? []).some(
				(/** @type {any} */ e) => e.extension === 'transferFeeAmount' && Number(e.state?.withheldAmount) > 0
			);
			/** @type {TokenAccount['blocked']} */
			const blocked = info.isNative
				? 'native'
				: info.state === 'frozen'
					? 'frozen'
					: info.closeAuthority && info.closeAuthority !== owner
						? 'close_authority'
						: withheld
							? 'withheld_fees'
							: null;
			return {
				address: pubkey,
				mint: info.mint,
				program: programs[i],
				amountRaw: info.tokenAmount.amount,
				lamports: Number(account.lamports),
				blocked
			};
		})
	);
}

/**
 * What the wallet holds on-chain, by mint, and how many empty accounts it could close
 * @param {string} owner @returns {Promise<import('#lib/types.js').OwnerAccounts>}
 */
export async function ownerAccounts(owner) {
	const [accounts, balance] = await Promise.all([
		tokenAccounts(owner),
		rpc.getBalance(address(owner), { commitment: 'confirmed' }).send()
	]);
	/** @type {import('#lib/types.js').OwnerAccounts} */
	const result = { solLamports: Number(balance.value), mints: {}, empty: { count: 0, lamports: 0 } };
	for (const a of accounts) {
		if (a.amountRaw === '0') {
			if (a.blocked === null || a.blocked === 'native') {
				result.empty.count += 1;
				result.empty.lamports += a.lamports;
			}
			continue;
		}
		const m = (result.mints[a.mint] ??= { amountRaw: '0', lamports: 0, count: 0, blocked: null });
		m.amountRaw = String(BigInt(m.amountRaw) + BigInt(a.amountRaw));
		m.lamports += a.lamports;
		m.count += 1;
		if (a.blocked && a.blocked !== 'native') m.blocked = a.blocked;
	}
	return result;
}

/**
 * Transactions that burn the balance left in the accounts of `mints` and close them, plus every empty account
 * when `empty` is set. Accounts that can't be closed (frozen, someone else's close authority…) are left out.
 * @param {string} owner @param {string[]} mints @param {boolean} empty
 * @returns {Promise<import('#lib/types.js').CloseBatch[]>}
 */
export async function buildCloseTransactions(owner, mints, empty) {
	const wanted = new Set(mints);
	const accounts = (await tokenAccounts(owner)).filter((a) =>
		a.amountRaw === '0' ? empty && (a.blocked === null || a.blocked === 'native') : wanted.has(a.mint) && a.blocked === null
	);
	if (!accounts.length) return [];

	const signer = createNoopSigner(address(owner));
	const { value: blockhash } = await rpc.getLatestBlockhash({ commitment: 'confirmed' }).send();

	/** @param {TokenAccount[]} batch */
	const message = (batch) =>
		pipe(
			createTransactionMessage({ version: 0 }),
			(m) => setTransactionMessageFeePayerSigner(signer, m),
			(m) => setTransactionMessageLifetimeUsingBlockhash(blockhash, m),
			(m) =>
				appendTransactionMessageInstructions(
					[
						getSetComputeUnitLimitInstruction({ units: 10_000 + UNITS_PER_ACCOUNT * batch.length }),
						getSetComputeUnitPriceInstruction({ microLamports: MICRO_LAMPORTS_PER_UNIT }),
						...batch.flatMap((a) => instructions(a, signer))
					],
					m
				)
		);

	/** @type {import('#lib/types.js').CloseBatch[]} */
	const batches = [];
	/** @type {TokenAccount[]} */
	let batch = [];
	const flush = () => {
		if (!batch.length) return;
		batches.push({
			transaction: getBase64EncodedWireTransaction(compileTransaction(message(batch))),
			mints: [...new Set(batch.map((a) => (a.amountRaw === '0' ? '' : a.mint)))],
			accounts: batch.length,
			lamports: batch.reduce((sum, a) => sum + a.lamports, 0)
		});
		batch = [];
	};
	for (const account of accounts) {
		if (batch.length >= MAX_PER_TX || !isTransactionMessageWithinSizeLimit(message([...batch, account]))) flush();
		batch.push(account);
	}
	flush();
	return batches;
}

/**
 * Burn what's left (if anything), then close the account, rent back to the owner
 * @param {TokenAccount} a @param {import('@solana/kit').TransactionSigner} owner
 */
function instructions(a, owner) {
	const is2022 = a.program === TOKEN_2022_PROGRAM_ADDRESS;
	const burn = is2022 ? getBurnInstruction2022 : getBurnInstruction;
	const close = is2022 ? getCloseAccountInstruction2022 : getCloseAccountInstruction;
	const account = address(a.address);
	return [
		...(a.amountRaw !== '0' && a.blocked !== 'native'
			? [burn({ account, mint: address(a.mint), authority: owner, amount: BigInt(a.amountRaw) })]
			: []),
		close({ account, destination: owner.address, owner })
	];
}

/**
 * Sends a transaction the wallet signed. Preflight runs first, so a transaction that would fail is refused here.
 * Preflight doesn't check signatures, so one the wallet didn't sign is refused before it goes out.
 * @param {string} base64 @returns {Promise<string>} its signature
 */
export async function sendTransaction(base64) {
	const transaction = getTransactionDecoder().decode(getBase64Encoder().encode(base64));
	if (!isFullySignedTransaction(transaction)) throw new Error('The wallet did not sign this transaction');
	return rpc
		.sendTransaction(/** @type {import('@solana/kit').Base64EncodedWireTransaction} */ (base64), {
			encoding: 'base64',
			preflightCommitment: 'confirmed',
			maxRetries: 5n
		})
		.send();
}

/**
 * Where each transaction stands: confirmed, failed, or not seen yet
 * @param {string[]} signatures @returns {Promise<('confirmed' | 'failed' | null)[]>}
 */
export async function signatureStatuses(signatures) {
	const { value } = await rpc.getSignatureStatuses(signatures.map((s) => signature(s))).send();
	return value.map((s) => {
		if (!s) return null;
		if (s.err) return 'failed';
		return s.confirmationStatus === 'confirmed' || s.confirmationStatus === 'finalized' ? 'confirmed' : null;
	});
}
