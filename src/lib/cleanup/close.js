// Closing: the server builds transactions that burn what's left in dead token accounts and close them, the wallet
// signs them all in one prompt, the server sends them, and the page watches them land.
import { signTransactions } from '#lib/connect/wallets.svelte.js';
import { fromBase64, isRejection, toBase64 } from './bytes.js';

/** What one transaction costs in fees, about: base fee plus a small priority fee */
export const FEE_LAMPORTS = 10_000;
/** Accounts per transaction, about (the server packs up to 12) */
export const ACCOUNTS_PER_TX = 10;
const CONFIRM_TIMEOUT_MS = 90_000;

/**
 * @typedef {{ owner: string, mints: string[], check: string[], empty: boolean }} CloseRequest
 * @typedef {import('#lib/types.js').CloseBatch & import('#lib/types.js').TxResult} BatchResult
 * @typedef {{ batches: BatchResult[], kept: string[], rejected: boolean, error: string | null }} CloseResult
 * @typedef {{ phase: 'prepare' | 'sign' | 'send' | 'confirm', done: number, total: number }} Step
 */

/**
 * @param {CloseRequest} request
 * @param {(step: Step) => void} onstep
 * @returns {Promise<CloseResult>}
 */
export async function closeAccounts(request, onstep) {
	onstep({ phase: 'prepare', done: 0, total: 0 });
	const res = await fetch('/api/close', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(request)
	}).catch(() => null);
	if (!res?.ok) return { batches: [], kept: [], rejected: false, error: 'prepare' };
	/** @type {{ batches: import('#lib/types.js').CloseBatch[], kept: string[] }} */
	const { batches, kept } = await res.json();
	if (!batches.length) return { batches: [], kept, rejected: false, error: null };

	onstep({ phase: 'sign', done: 0, total: batches.length });
	/** @type {Uint8Array[]} */
	let signed;
	try {
		signed = await signTransactions(batches.map((b) => fromBase64(b.transaction)));
	} catch (e) {
		return { batches: [], kept, rejected: isRejection(e), error: isRejection(e) ? null : 'sign' };
	}

	/** @type {BatchResult[]} */
	const results = [];
	for (const [i, batch] of batches.entries()) {
		onstep({ phase: 'send', done: i, total: batches.length });
		const sent = await fetch('/api/send', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ transaction: toBase64(signed[i]) })
		})
			.then((r) => (r.ok ? r.json() : { signature: null, error: `HTTP ${r.status}` }))
			.catch((e) => ({ signature: null, error: String(e) }));
		results.push({ ...batch, status: sent.signature ? 'confirmed' : 'failed', signature: sent.signature, error: sent.error });
	}

	const waiting = results.filter((r) => r.signature);
	const started = Date.now();
	let confirmed = 0;
	/** @type {Set<string>} */
	const settled = new Set();
	while (settled.size < waiting.length && Date.now() - started < CONFIRM_TIMEOUT_MS) {
		onstep({ phase: 'confirm', done: confirmed, total: waiting.length });
		await new Promise((resolve) => setTimeout(resolve, 1500));
		const open = waiting.filter((r) => !settled.has(/** @type {string} */ (r.signature)));
		const statuses = await fetch(`/api/status?signatures=${open.map((r) => r.signature).join(',')}`)
			.then((r) => (r.ok ? r.json() : null))
			.catch(() => null);
		if (!statuses) continue;
		open.forEach((r, i) => {
			if (!statuses[i]) return;
			settled.add(/** @type {string} */ (r.signature));
			if (statuses[i] === 'failed') Object.assign(r, { status: 'failed', error: 'failed_onchain' });
			else confirmed += 1;
		});
	}
	for (const r of waiting)
		if (!settled.has(/** @type {string} */ (r.signature))) Object.assign(r, { status: 'failed', error: 'not_confirmed' });
	return { batches: results, kept, rejected: false, error: null };
}
