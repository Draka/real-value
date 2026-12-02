// Browser wallets through the Wallet Standard (Phantom, Solflare, Backpack… all register themselves on the page).
// Keeps the list of Solana wallets found, the one connected and its address. The last wallet used is remembered
// so the next visit reconnects silently, without a prompt. The wallet signs the cleanup transactions here.
import { getWallets } from '@wallet-standard/app';
import { StandardConnect, StandardDisconnect, StandardEvents } from '@wallet-standard/features';
import { SolanaSignAndSendTransaction, SolanaSignTransaction } from '@solana/wallet-standard-features';

const CHAIN = /** @type {const} */ ('solana:mainnet');
const REMEMBER_KEY = 'real-value-wallet';

/** @typedef {import('@wallet-standard/base').Wallet} Wallet */
/** @typedef {import('@wallet-standard/base').WalletAccount} WalletAccount */

export const connection = $state({
	/** @type {Wallet[]} Solana wallets installed in this browser */
	wallets: [],
	/** @type {Wallet | null} */
	wallet: null,
	/** @type {string | null} the connected account's address */
	address: null,
	/** @type {WalletAccount | null} */
	account: null,
	/** @type {'idle' | 'connecting' | 'error'} */
	status: 'idle'
});

/** @param {Wallet} w */
const isSolanaWallet = (w) =>
	w.chains.includes(CHAIN) && StandardConnect in w.features && SolanaSignAndSendTransaction in w.features;

let started = false;
/** @type {(() => void) | null} */
let stopEvents = null;

/** Starts listening for wallets and reconnects the last one silently. Call once, in the browser. */
export function startWallets() {
	if (started) return;
	started = true;
	const registry = getWallets();
	const refresh = () => {
		connection.wallets = registry.get().filter(isSolanaWallet);
		const remembered = localStorage.getItem(REMEMBER_KEY);
		const match = connection.wallets.find((w) => w.name === remembered);
		if (match && !connection.wallet) connect(match, true);
	};
	registry.on('register', refresh);
	registry.on('unregister', refresh);
	refresh();
}

/**
 * @param {Wallet} wallet
 * @param {boolean} [silent]  only use an account already authorized, never prompt
 * @returns {Promise<string | null>} the connected address
 */
export async function connect(wallet, silent = false) {
	connection.status = 'connecting';
	try {
		/** @type {import('@wallet-standard/features').StandardConnectFeature} */
		const features = /** @type {any} */ (wallet.features);
		const { accounts } = await features[StandardConnect].connect({ silent });
		const account = accounts.find((a) => a.chains.includes(CHAIN)) ?? accounts[0];
		if (!account) {
			connection.status = 'idle';
			return null;
		}
		use(wallet, account);
		localStorage.setItem(REMEMBER_KEY, wallet.name);
		return account.address;
	} catch {
		connection.status = silent ? 'idle' : 'error';
		return null;
	}
}

export async function disconnect() {
	const wallet = connection.wallet;
	stopEvents?.();
	stopEvents = null;
	Object.assign(connection, { wallet: null, address: null, account: null, status: 'idle' });
	localStorage.removeItem(REMEMBER_KEY);
	/** @type {Partial<import('@wallet-standard/features').StandardDisconnectFeature>} */
	const features = /** @type {any} */ (wallet?.features ?? {});
	await features[StandardDisconnect]?.disconnect().catch(() => {});
}

/**
 * Makes a wallet the connected one and follows account switches inside it
 * @param {Wallet} wallet
 * @param {WalletAccount} account
 */
function use(wallet, account) {
	stopEvents?.();
	Object.assign(connection, { wallet, account, address: account.address, status: 'idle' });
	/** @type {Partial<import('@wallet-standard/features').StandardEventsFeature>} */
	const features = /** @type {any} */ (wallet.features);
	stopEvents =
		features[StandardEvents]?.on('change', ({ accounts }) => {
			if (!accounts) return;
			const account = accounts.find((a) => a.chains.includes(CHAIN));
			if (account) Object.assign(connection, { account, address: account.address });
			else disconnect();
		}) ?? null;
}

/** Whether the connected wallet can sign without sending (every cleanup needs it) */
export const canSign = () => Boolean(connection.wallet && SolanaSignTransaction in connection.wallet.features);

/**
 * Asks the wallet to sign several transactions in one prompt
 * @param {Uint8Array[]} transactions  wire transactions, unsigned
 * @returns {Promise<Uint8Array[]>} the same transactions, signed
 */
export async function signTransactions(transactions) {
	const { wallet, account } = connection;
	if (!wallet || !account || !canSign()) throw new Error('No wallet that can sign is connected');
	/** @type {import('@solana/wallet-standard-features').SolanaSignTransactionFeature} */
	const features = /** @type {any} */ (wallet.features);
	const outputs = await features[SolanaSignTransaction].signTransaction(
		...transactions.map((transaction) => ({ account, transaction, chain: CHAIN }))
	);
	return outputs.map((o) => o.signedTransaction);
}
