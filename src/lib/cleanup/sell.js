// Selling: Jupiter builds a swap to USDC for each token, the wallet signs them all in one prompt, Jupiter lands them.
// A token whose guaranteed price has dropped well below what the page showed is left out instead of sold.
import { signTransactions } from '#lib/connect/wallets.svelte.js';
import { fromBase64, isRejection, toBase64 } from './bytes.js';

/** Below this share of the price shown on the page, the token is not sold */
export const MIN_SHARE = 0.9;
const PARALLEL = 3;

/**
 * @typedef {{ mint: string, amountRaw: string, expectUsd: number }} SellItem
 * @typedef {{ mint: string, status: 'sold' | 'skipped' | 'failed', reason: 'no_route' | 'price_moved' | 'rejected' | 'error' | null, signature: string | null, outUsd: number | null, detail: string | null }} SellResult
 * @typedef {{ phase: 'orders' | 'sign' | 'send', done: number, total: number }} Step
 */

/**
 * @param {SellItem[]} items
 * @param {string} owner
 * @param {(step: Step) => void} onstep
 * @returns {Promise<SellResult[]>}
 */
export async function sellTokens(items, owner, onstep) {
	/** @type {SellResult[]} */
	const results = [];
	/** @type {import('#lib/types.js').Order[]} */
	const ready = [];
	/** @param {string} mint @param {SellResult['reason']} reason @param {string | null} [detail] */
	const skip = (mint, reason, detail = null) =>
		results.push({ mint, status: reason === 'error' ? 'failed' : 'skipped', reason, signature: null, outUsd: null, detail });

	for (const [i, item] of items.entries()) {
		onstep({ phase: 'orders', done: i, total: items.length });
		const params = new URLSearchParams({ mint: item.mint, amount: item.amountRaw, taker: owner });
		const res = await fetch(`/api/swap/order?${params}`).catch(() => null);
		/** @type {import('#lib/types.js').Order | null} */
		const order = res?.ok ? await res.json() : null;
		if (!order) skip(item.mint, 'error');
		else if (!order.transaction || !order.requestId) skip(item.mint, 'no_route', order.error);
		else if ((order.minUsd ?? order.outUsd ?? 0) < item.expectUsd * MIN_SHARE) skip(item.mint, 'price_moved');
		else ready.push(order);
	}
	if (!ready.length) return results;

	onstep({ phase: 'sign', done: 0, total: ready.length });
	/** @type {Uint8Array[]} */
	let signed;
	try {
		signed = await signTransactions(ready.map((o) => fromBase64(/** @type {string} */ (o.transaction))));
	} catch (e) {
		for (const o of ready) skip(o.mint, isRejection(e) ? 'rejected' : 'error', e instanceof Error ? e.message : null);
		return results;
	}

	let done = 0;
	onstep({ phase: 'send', done, total: ready.length });
	const queue = ready.map((order, i) => ({ order, transaction: signed[i] }));
	const worker = async () => {
		for (let job = queue.shift(); job; job = queue.shift()) {
			const { order, transaction } = job;
			const res = await fetch('/api/swap/execute', {
				method: 'POST',
				headers: { 'content-type': 'application/json' },
				body: JSON.stringify({ signedTransaction: toBase64(transaction), requestId: order.requestId })
			}).catch(() => null);
			/** @type {import('#lib/types.js').Execution | null} */
			const out = res?.ok ? await res.json() : null;
			results.push({
				mint: order.mint,
				status: out?.ok ? 'sold' : 'failed',
				reason: out?.ok ? null : 'error',
				signature: out?.signature ?? null,
				outUsd: out?.outUsd ?? null,
				detail: out?.error ?? null
			});
			onstep({ phase: 'send', done: ++done, total: ready.length });
		}
	};
	await Promise.all(Array.from({ length: PARALLEL }, worker));
	return results;
}
