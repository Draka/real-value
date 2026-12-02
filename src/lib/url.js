// The URL says where we are: the route is the wallet, the `modal` parameter the open modal (address, connect,
// sell, close).
// Every UI change that should survive a reload is a link built with these helpers.

/** @typedef {{ readonly href: string }} WithHref page.url (read-only in Kit 3) or a URL */

/** The same page with some parameters changed (null removes them)
 * @param {WithHref} url @param {Record<string, string | null>} changes */
export function withParams(url, changes) {
	const u = new URL(url.href);
	for (const [key, value] of Object.entries(changes)) {
		if (value === null || value === '') u.searchParams.delete(key);
		else u.searchParams.set(key, value);
	}
	return u.pathname + u.search;
}

/** @param {WithHref} url @param {'address' | 'connect' | 'sell' | 'close'} name */
export const openModal = (url, name) => withParams(url, { modal: name });

/** @param {WithHref} url */
export const closeModal = (url) => withParams(url, { modal: null });

/** @param {string} address */
export const walletPath = (address) => `/wallet/${address}`;

/** @param {string} address */
export const solscanUrl = (address) => `https://solscan.io/account/${address}`;

/** @param {string} signature */
export const txUrl = (signature) => `https://solscan.io/tx/${signature}`;

/** Where to learn more about a token: its CoinGecko page if listed, else its GeckoTerminal page
 * @param {{ mint: string, coinId: string | null }} token */
export const tokenUrl = ({ mint, coinId }) =>
	coinId ? `https://www.coingecko.com/en/coins/${coinId}` : `https://www.geckoterminal.com/solana/tokens/${mint}`;

/** A public wallet with long-tail tokens of every kind and clean names, for trying the app without your own */
export const DEMO_WALLET = '3ampiiA7W6f32iDZENhazXiy2bRX6xLXSxthiZcWn71Y';
