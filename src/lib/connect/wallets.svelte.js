// Browser wallets through the Wallet Standard (Phantom, Solflare, Backpack… all register themselves on the page).
// Keeps the list of Solana wallets found, the one connected and its address. The last wallet used is remembered
// so the next visit reconnects silently, without a prompt.
import { getWallets } from '@wallet-standard/app';
import { StandardConnect, StandardDisconnect, StandardEvents } from '@wallet-standard/features';
import { SolanaSignAndSendTransaction } from '@solana/wallet-standard-features';

const CHAIN = 'solana:mainnet';
const REMEMBER_KEY = 'real-value-wallet';

/** @typedef {import('@wallet-standard/base').Wallet} Wallet */

export const connection = $state({
	/** @type {Wallet[]} Solana wallets installed in this browser */
	wallets: [],
	/** @type {Wallet | null} */
	wallet: null,
	/** @type {string | null} the connected account's address */
	address: null,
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
		use(wallet, account.address);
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
	Object.assign(connection, { wallet: null, address: null, status: 'idle' });
	localStorage.removeItem(REMEMBER_KEY);
	/** @type {Partial<import('@wallet-standard/features').StandardDisconnectFeature>} */
	const features = /** @type {any} */ (wallet?.features ?? {});
	await features[StandardDisconnect]?.disconnect().catch(() => {});
}

/**
 * Makes a wallet the connected one and follows account switches inside it
 * @param {Wallet} wallet
 * @param {string} address
 */
function use(wallet, address) {
	stopEvents?.();
	Object.assign(connection, { wallet, address, status: 'idle' });
	/** @type {Partial<import('@wallet-standard/features').StandardEventsFeature>} */
	const features = /** @type {any} */ (wallet.features);
	stopEvents =
		features[StandardEvents]?.on('change', ({ accounts }) => {
			if (!accounts) return;
			const account = accounts.find((a) => a.chains.includes(CHAIN));
			if (account) connection.address = account.address;
			else disconnect();
		}) ?? null;
}
