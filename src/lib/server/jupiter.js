// Jupiter quotes (server only): how many USDC the whole holding would fetch right now.
// Jupiter's keyless tier answers about 100 requests per 60-second sliding window (x-ratelimit-* headers, checked
// 2026-12-02), so calls go through a single queue spaced just under that rate; a 429 waits for the window to free
// up. Answers are cached for a minute.
import { JUPITER_API_KEY } from '$app/env/private';
import { USDC_MINT } from '#lib/tokens.js';

const URL_QUOTE = 'https://api.jup.ag/swap/v1/quote';
const GAP_MS = 650;
const CACHE_MS = 60_000;

/** @type {Map<string, { at: number, quote: Promise<import('#lib/types.js').Quote> }>} */
const cache = new Map();
let queue = Promise.resolve();

/**
 * @param {string} mint
 * @param {string} amountRaw  integer amount in the token's smallest unit
 * @returns {Promise<import('#lib/types.js').Quote>}
 */
export function quoteToUsdc(mint, amountRaw) {
	const key = `${mint}:${amountRaw}`;
	const hit = cache.get(key);
	if (hit && Date.now() - hit.at < CACHE_MS) return hit.quote;

	const quote = queue.then(() => fetchQuote(mint, amountRaw));
	queue = quote.then(wait, wait);
	cache.set(key, { at: Date.now(), quote });
	quote.catch(() => cache.delete(key));
	return quote;
}

function wait() {
	return new Promise((resolve) => setTimeout(resolve, GAP_MS));
}

/**
 * @param {string} mint
 * @param {string} amountRaw
 * @param {number} [attempt]
 * @returns {Promise<import('#lib/types.js').Quote>}
 */
async function fetchQuote(mint, amountRaw, attempt = 0) {
	const params = new URLSearchParams({
		inputMint: mint,
		outputMint: USDC_MINT,
		amount: amountRaw,
		slippageBps: '100'
	});
	/** @type {Record<string, string>} */
	const headers = { accept: 'application/json' };
	if (JUPITER_API_KEY) headers['x-api-key'] = JUPITER_API_KEY;

	const res = await fetch(`${URL_QUOTE}?${params}`, { headers });
	if (res.status === 429 && attempt < 3) {
		const reset = Number(res.headers.get('x-ratelimit-reset'));
		const ms = reset ? Math.max(500, reset * 1000 - Date.now()) : GAP_MS * 2;
		await new Promise((resolve) => setTimeout(resolve, ms));
		return fetchQuote(mint, amountRaw, attempt + 1);
	}
	const json = await res.json().catch(() => ({}));
	// Jupiter answers 400 with an error code when no route can sell the token
	if (!res.ok || !json.outAmount) {
		if (res.status >= 500 || res.status === 429) throw new Error(`Jupiter responded ${res.status}`);
		return { exitUsd: null, priceImpact: null };
	}
	return { exitUsd: Number(json.outAmount) / 1e6, priceImpact: Number(json.priceImpactPct) };
}
