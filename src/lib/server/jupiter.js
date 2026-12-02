// Jupiter (server only): quotes (how many USDC the whole holding would fetch right now) and swaps (Swap API v2:
// /order builds the transaction for the connected wallet, the wallet signs it, /execute lands it).
// Jupiter's keyless tier answers about 100 requests per 60-second sliding window (x-ratelimit-* headers, checked
// 2026-12-02), so quotes and orders go through a single queue spaced just under that rate; a 429 waits for the
// window to free up. Quotes are cached for a minute. /execute has its own, larger allowance and skips the queue.
import { JUPITER_API_KEY } from '$app/env/private';
import { USDC_MINT } from '#lib/tokens.js';

const URL_QUOTE = 'https://api.jup.ag/swap/v1/quote';
const URL_SWAP = 'https://api.jup.ag/swap/v2';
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

	const quote = inQueue(() => fetchQuote(mint, amountRaw));
	cache.set(key, { at: Date.now(), quote });
	quote.catch(() => cache.delete(key));
	return quote;
}

/**
 * Runs a Jupiter call in its turn, one at a time, GAP_MS apart
 * @template T @param {() => Promise<T>} fn @returns {Promise<T>}
 */
function inQueue(fn) {
	const result = queue.then(fn);
	queue = result.then(wait, wait);
	return result;
}

/** @returns {Record<string, string>} */
function headers() {
	/** @type {Record<string, string>} */
	const h = { accept: 'application/json' };
	if (JUPITER_API_KEY) h['x-api-key'] = JUPITER_API_KEY;
	return h;
}

/**
 * A fetch that waits and tries again (up to 3 times) when Jupiter says too many requests
 * @param {string} url @param {RequestInit} [init] @param {number} [attempt] @returns {Promise<Response>}
 */
async function jupiterFetch(url, init, attempt = 0) {
	const res = await fetch(url, init);
	if (res.status !== 429 || attempt >= 3) return res;
	const reset = Number(res.headers.get('x-ratelimit-reset'));
	const ms = reset ? Math.max(500, reset * 1000 - Date.now()) : GAP_MS * 2;
	await new Promise((resolve) => setTimeout(resolve, ms));
	return jupiterFetch(url, init, attempt + 1);
}

/**
 * A swap of the whole amount to USDC, built for the wallet that will sign it
 * @param {string} mint @param {string} amountRaw @param {string} taker
 * @returns {Promise<import('#lib/types.js').Order>}
 */
export function orderToUsdc(mint, amountRaw, taker) {
	return inQueue(async () => {
		const params = new URLSearchParams({ inputMint: mint, outputMint: USDC_MINT, amount: amountRaw, taker });
		const res = await jupiterFetch(`${URL_SWAP}/order?${params}`, { headers: headers() });
		const json = await res.json().catch(() => ({}));
		if (res.status >= 500 || res.status === 429) throw new Error(`Jupiter /order responded ${res.status}`);
		return {
			mint,
			transaction: json.transaction || null,
			requestId: json.requestId ?? null,
			outUsd: json.outAmount ? Number(json.outAmount) / 1e6 : null,
			minUsd: json.otherAmountThreshold ? Number(json.otherAmountThreshold) / 1e6 : null,
			error: json.transaction ? null : (json.errorMessage ?? json.error ?? 'No route')
		};
	});
}

/**
 * Lands a swap the wallet signed. Jupiter sends it and waits for the result
 * @param {string} signedTransaction  base64 @param {string} requestId
 * @returns {Promise<import('#lib/types.js').Execution>}
 */
export async function executeSwap(signedTransaction, requestId) {
	const res = await jupiterFetch(`${URL_SWAP}/execute`, {
		method: 'POST',
		headers: { ...headers(), 'content-type': 'application/json' },
		body: JSON.stringify({ signedTransaction, requestId })
	});
	const json = await res.json().catch(() => ({}));
	if (!res.ok && !json.status) throw new Error(`Jupiter /execute responded ${res.status}`);
	const ok = json.status === 'Success';
	return {
		ok,
		signature: json.signature ?? null,
		outUsd: ok && json.totalOutputAmount ? Number(json.totalOutputAmount) / 1e6 : null,
		error: ok ? null : (json.error ?? `Swap failed (code ${json.code ?? res.status})`)
	};
}

function wait() {
	return new Promise((resolve) => setTimeout(resolve, GAP_MS));
}

/**
 * @param {string} mint
 * @param {string} amountRaw
 * @returns {Promise<import('#lib/types.js').Quote>}
 */
async function fetchQuote(mint, amountRaw) {
	const params = new URLSearchParams({
		inputMint: mint,
		outputMint: USDC_MINT,
		amount: amountRaw,
		slippageBps: '100'
	});
	const res = await jupiterFetch(`${URL_QUOTE}?${params}`, { headers: headers() });
	const json = await res.json().catch(() => ({}));
	// Jupiter answers 400 with an error code when no route can sell the token
	if (!res.ok || !json.outAmount) {
		if (res.status >= 500 || res.status === 429) throw new Error(`Jupiter responded ${res.status}`);
		return { exitUsd: null, priceImpact: null };
	}
	return { exitUsd: Number(json.outAmount) / 1e6, priceImpact: Number(json.priceImpactPct) };
}
