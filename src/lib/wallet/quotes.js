// Asks the server for a Jupiter quote of each holding that needs one, biggest listed value first, one at a time
// (the server spaces them to Jupiter's rate limit anyway). `retry` asks again for the ones that failed.

/**
 * @param {import('#lib/types.js').Holding[]} holdings
 * @param {(mint: string, quote: import('#lib/types.js').Quote | null | undefined) => void} onQuote
 *   undefined: asking (again) · null: the quote failed
 */
export function createQuotes(holdings, onQuote) {
	const controller = new AbortController();
	/** @type {import('#lib/types.js').Holding[]} */
	let queue = holdings
		.filter((h) => h.plan === 'quote' && !h.info?.honeypot)
		.sort((a, b) => (b.listUsd ?? -1) - (a.listUsd ?? -1));
	let running = false;

	async function run() {
		if (running) return;
		running = true;
		while (queue.length && !controller.signal.aborted) {
			const h = /** @type {import('#lib/types.js').Holding} */ (queue.shift());
			try {
				const params = new URLSearchParams({ mint: h.mint, amount: h.amountRaw });
				const res = await fetch(`/api/quote?${params}`, { signal: controller.signal });
				onQuote(h.mint, res.ok ? await res.json() : null);
			} catch {
				if (!controller.signal.aborted) onQuote(h.mint, null);
			}
		}
		running = false;
	}
	run();

	return {
		/** @param {import('#lib/types.js').Holding[]} failed */
		retry(failed) {
			for (const h of failed) onQuote(h.mint, undefined);
			queue.push(...failed);
			run();
		},
		stop: () => controller.abort()
	};
}
