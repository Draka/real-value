// CoinGecko Pro API client (server only): wallet holdings, token risk info and the SOL price
import { COINGECKO_API_KEY } from '$app/env/private';
import { SOL_MINT } from '#lib/tokens.js';

const BASE = 'https://pro-api.coingecko.com/api/v3/onchain';
const PAGE_SIZE = 100;
const MAX_PAGES = 10;

/**
 * @param {string} path
 * @returns {Promise<any>} parsed JSON, or null on 404
 */
async function get(path) {
	const res = await fetch(BASE + path, {
		headers: { 'x-cg-pro-api-key': COINGECKO_API_KEY, accept: 'application/json' }
	});
	if (res.status === 404) return null;
	if (!res.ok) throw new Error(`CoinGecko responded ${res.status} for ${path.split('?')[0]}`);
	return res.json();
}

/**
 * Every Solana token a wallet holds, with CoinGecko's price and value for each.
 * @param {string} wallet
 * @returns {Promise<import('#lib/types.js').CgBalance[]>}
 */
export async function getWalletBalances(wallet) {
	/** @type {import('#lib/types.js').CgBalance[]} */
	const all = [];
	for (let page = 1; page <= MAX_PAGES; page++) {
		const json = await get(`/wallets/${wallet}/balances?networks=solana&per_page=${PAGE_SIZE}&page=${page}`);
		const balances = json?.data?.attributes?.balances ?? [];
		all.push(...balances);
		if (balances.length < PAGE_SIZE) break;
	}
	return all;
}

/**
 * What CoinGecko knows about a token besides its price: honeypot and freeze flags, logo, holder count.
 * @param {string} mint
 * @returns {Promise<import('#lib/types.js').TokenInfo | null>} null when CoinGecko doesn't know the token
 */
export async function getTokenInfo(mint) {
	const json = await get(`/networks/solana/tokens/${mint}/info`);
	const a = json?.data?.attributes;
	if (!a) return null;
	const image = typeof a.image_url === 'string' && a.image_url.startsWith('https://') ? a.image_url : null;
	return {
		freezeAuthority: a.freeze_authority === 'yes',
		honeypot: a.is_honeypot === 'yes',
		image,
		holders: a.holders?.count ?? null
	};
}

/** @returns {Promise<number>} the USD price of SOL */
export async function getSolPrice() {
	const json = await get(`/simple/networks/solana/token_price/${SOL_MINT}`);
	const price = Number(json?.data?.attributes?.token_prices?.[SOL_MINT]);
	if (!price) throw new Error('CoinGecko returned no SOL price');
	return price;
}
