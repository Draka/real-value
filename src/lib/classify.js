// Puts each holding in a category from its CoinGecko list value, its Jupiter exit value and CoinGecko's risk data.
// Pure logic, no DOM: it runs on the server and in the browser and can be tested with node.

/** Selling must return at least this share of the list value to count as "sellable" */
export const SELLABLE_RATIO = 0.8;

/**
 * @param {import('#lib/types.js').Holding} holding
 * @param {import('#lib/types.js').Quote | null | undefined} quote  undefined while Jupiter hasn't answered, null if it failed
 * @param {number} rentUsd  the deposit closing the token account gives back, in USD
 * @returns {{ category: import('#lib/types.js').Category, exitUsd: number | null, reason: string }}
 *   exitUsd counts toward "you can recover" only for sellable and loss
 */
export function classify(holding, quote, rentUsd) {
	if (holding.plan === 'cash') return { category: 'sellable', exitUsd: holding.listUsd, reason: 'cash' };
	if (holding.plan === 'dust') return { category: 'dust', exitUsd: null, reason: 'below_rent' };
	if (holding.plan === 'skipped') return { category: 'skipped', exitUsd: null, reason: 'not_quoted' };
	// A honeypot lets you buy but blocks selling: whatever a quote says, the money can't come out
	if (holding.info?.honeypot) return { category: 'cant_sell', exitUsd: null, reason: 'honeypot' };
	if (quote === undefined) return { category: 'pending', exitUsd: null, reason: 'quoting' };
	if (quote === null) return { category: 'failed', exitUsd: null, reason: 'quote_failed' };

	const { exitUsd } = quote;
	if (exitUsd === null) return { category: 'cant_sell', exitUsd: null, reason: 'no_route' };
	if (exitUsd < rentUsd) return { category: 'dust', exitUsd, reason: 'below_rent' };
	if (holding.listUsd !== null && exitUsd < holding.listUsd * SELLABLE_RATIO) {
		return { category: 'loss', exitUsd, reason: 'gap' };
	}
	return { category: 'sellable', exitUsd, reason: 'ok' };
}
