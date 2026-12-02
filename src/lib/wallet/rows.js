// Turns holdings plus the quotes received so far into groups of rows and the totals above them
import { classify } from '#lib/classify.js';
import { QUOTE_GAP_MS, TOKEN_ACCOUNT_RENT_SOL } from '#lib/tokens.js';

/**
 * @typedef {ReturnType<typeof classify> & { holding: import('#lib/types.js').Holding, quote: import('#lib/types.js').Quote | null | undefined }} Row
 * @typedef {{ category: import('#lib/types.js').Category, rows: Row[], subtotalUsd: number }} Group
 */

/** Order of the groups on the page: what's waiting first, then what you can act on, then what's left */
const ORDER = /** @type {const} */ (['pending', 'failed', 'sellable', 'loss', 'cant_sell', 'dust', 'skipped']);

/**
 * @param {import('#lib/types.js').Holding[]} holdings
 * @param {Record<string, import('#lib/types.js').Quote | null>} quotes
 * @param {number} rentUsd
 * @returns {Row[]}
 */
export function buildRows(holdings, quotes, rentUsd) {
	return holdings.map((holding) => {
		const quote = quotes[holding.mint];
		return { holding, quote, ...classify(holding, quote, rentUsd) };
	});
}

/**
 * Rows grouped by category. Groups you can sell from are sorted by what selling pays; the rest by listed value.
 * @param {Row[]} rows
 * @returns {Group[]} only non-empty groups
 */
export function groupRows(rows) {
	return ORDER.map((category) => {
		const inGroup = rows.filter((r) => r.category === category);
		const byExit = category === 'sellable' || category === 'loss';
		inGroup.sort((a, b) =>
			byExit ? (b.exitUsd ?? 0) - (a.exitUsd ?? 0) : (b.holding.listUsd ?? -1) - (a.holding.listUsd ?? -1)
		);
		const subtotalUsd = sum(inGroup.map((r) => (byExit ? (r.exitUsd ?? 0) : (r.holding.listUsd ?? 0))));
		return { category, rows: inGroup, subtotalUsd };
	}).filter((g) => g.rows.length > 0);
}

/**
 * @param {Row[]} rows
 * @param {number} solPrice
 */
export function totals(rows, solPrice) {
	const count = (/** @type {import('#lib/types.js').Category[]} */ ...cats) =>
		rows.filter((r) => cats.includes(r.category)).length;
	const quoted = rows.filter((r) => r.holding.plan === 'quote');
	const pending = count('pending');
	const closeable = count('cant_sell', 'dust');
	const reclaimSol = closeable * TOKEN_ACCOUNT_RENT_SOL;
	const listUsd = sum(rows.map((r) => r.holding.listUsd ?? 0));
	const sellUsd = sum(rows.filter((r) => r.category === 'sellable' || r.category === 'loss').map((r) => r.exitUsd ?? 0));
	const reclaimUsd = reclaimSol * solPrice;
	return {
		listUsd,
		sellUsd,
		sellCount: count('sellable', 'loss'),
		closeable,
		reclaimSol,
		reclaimUsd,
		recoverUsd: sellUsd + reclaimUsd,
		pending,
		failed: count('failed'),
		quotesDone: quoted.length - pending,
		quotesTotal: quoted.length,
		secondsLeft: Math.ceil((pending * QUOTE_GAP_MS) / 1000),
		done: pending === 0
	};
}

/** @param {number[]} values */
const sum = (values) => values.reduce((a, b) => a + b, 0);
