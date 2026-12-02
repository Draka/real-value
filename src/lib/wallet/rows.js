// Turns holdings plus the quotes received so far into groups of rows and the totals above them
import { classify } from '#lib/classify.js';
import { isOffensive, LAMPORTS_PER_SOL, QUOTE_GAP_MS, shortAddress, TOKEN_ACCOUNT_RENT_SOL } from '#lib/tokens.js';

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
 * What the wallet's owner can do with a row: sell it, close its account, or nothing (and why not).
 * Closing needs the on-chain accounts (`chain`): an account frozen by the token's creator, or one only someone
 * else may close, stays.
 * @param {Row} row
 * @param {import('#lib/types.js').OwnerAccounts | null} chain
 * @returns {{ action: 'sell' | 'close' | null, why: 'cash' | 'loading' | 'no_account' | 'frozen' | 'close_authority' | 'withheld_fees' | null }}
 */
export function actionFor(row, chain) {
	const { category, holding } = row;
	if (category === 'sellable' || category === 'loss')
		return holding.plan === 'cash' ? { action: null, why: 'cash' } : { action: 'sell', why: null };
	if (category !== 'cant_sell' && category !== 'dust') return { action: null, why: null };
	if (!chain) return { action: null, why: 'loading' };
	const accounts = chain.mints[holding.mint];
	if (!accounts) return { action: null, why: 'no_account' };
	if (accounts.blocked) return { action: null, why: accounts.blocked };
	return { action: 'close', why: null };
}

/**
 * SOL a dead row's accounts give back: read on-chain when we have it (deposits vary by account), else the usual
 * deposit. Accounts that can't be closed give nothing.
 * @param {Row} row @param {import('#lib/types.js').OwnerAccounts | null} chain
 */
export function closeSolFor(row, chain) {
	if (!chain) return TOKEN_ACCOUNT_RENT_SOL;
	const accounts = chain.mints[row.holding.mint];
	return accounts && !accounts.blocked ? accounts.lamports / LAMPORTS_PER_SOL : 0;
}

/**
 * @param {Row[]} rows
 * @param {number} solPrice
 * @param {import('#lib/types.js').OwnerAccounts | null} [chain]  on-chain accounts, once read
 */
export function totals(rows, solPrice, chain = null) {
	const count = (/** @type {import('#lib/types.js').Category[]} */ ...cats) =>
		rows.filter((r) => cats.includes(r.category)).length;
	const quoted = rows.filter((r) => r.holding.plan === 'quote');
	const pending = count('pending');
	const dead = rows.filter((r) => r.category === 'cant_sell' || r.category === 'dust');
	const closing = dead.map((r) => closeSolFor(r, chain)).filter((s) => s > 0);
	const closeable = closing.length;
	const closeSol = sum(closing);
	const emptyCount = chain?.empty.count ?? 0;
	const emptySol = (chain?.empty.lamports ?? 0) / LAMPORTS_PER_SOL;
	const reclaimSol = closeSol + emptySol;
	const listUsd = sum(rows.map((r) => r.holding.listUsd ?? 0));
	const sellUsd = sum(rows.filter((r) => r.category === 'sellable' || r.category === 'loss').map((r) => r.exitUsd ?? 0));
	const reclaimUsd = reclaimSol * solPrice;
	return {
		listUsd,
		sellUsd,
		sellCount: count('sellable', 'loss'),
		closeable,
		closeSol,
		closeUsd: closeSol * solPrice,
		emptyCount,
		emptySol,
		emptyUsd: emptySol * solPrice,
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

/**
 * Whether to show the name the token's creator chose: for tokens CoinGecko lists or that have a real market,
 * unless it is offensive. Otherwise the page shows the token's address.
 * @param {Row} row
 */
export function isTrusted(row) {
	const { holding: h, category } = row;
	return (h.coinId !== null || category === 'sellable' || category === 'loss') && !isOffensive(`${h.symbol} ${h.name}`);
}

/** @param {Row} row */
export const tokenLabel = (row) => (isTrusted(row) ? row.holding.symbol : shortAddress(row.holding.mint));

/** @param {number[]} values */
const sum = (values) => values.reduce((a, b) => a + b, 0);
