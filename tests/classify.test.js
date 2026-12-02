// Unit tests for the categories. Run: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { classify } from '../src/lib/classify.js';
import { findAddress, isOffensive } from '../src/lib/tokens.js';

const RENT = 0.15;
/** @param {Partial<import('../src/lib/types.js').Holding>} over @returns {import('../src/lib/types.js').Holding} */
const holding = (over) => ({
	mint: 'm', symbol: 'T', name: 'T', coinId: null, imitates: null, amount: 1, amountRaw: '1',
	listUsd: 10, reserveUsd: 1000, info: null, plan: 'quote', ...over
});
const quote = (/** @type {number | null} */ exitUsd) => ({ exitUsd, priceImpact: 0 });
const info = { freezeAuthority: false, honeypot: false, image: null, holders: null };

test('cash counts at its listed value without a quote', () => {
	assert.deepEqual(classify(holding({ plan: 'cash' }), undefined, RENT), { category: 'sellable', exitUsd: 10, reason: 'cash' });
});
test('listed below the deposit is dust without a quote', () => {
	assert.equal(classify(holding({ plan: 'dust', listUsd: 0.1 }), undefined, RENT).category, 'dust');
});
test('holdings beyond the quote limit are skipped', () => {
	assert.equal(classify(holding({ plan: 'skipped' }), undefined, RENT).category, 'skipped');
});
test('waiting and failed quotes are told apart', () => {
	assert.equal(classify(holding({}), undefined, RENT).category, 'pending');
	assert.equal(classify(holding({}), null, RENT).category, 'failed');
});
test('no market means it cannot be sold', () => {
	assert.equal(classify(holding({}), quote(null), RENT).category, 'cant_sell');
});
test('a honeypot cannot be sold, whatever the quote says, and adds nothing to the total', () => {
	const r = classify(holding({ info: { ...info, honeypot: true } }), quote(10), RENT);
	assert.deepEqual(r, { category: 'cant_sell', exitUsd: null, reason: 'honeypot' });
});
test('an exit below the deposit is dust', () => {
	assert.equal(classify(holding({}), quote(0.1), RENT).category, 'dust');
});
test('80 % of the list value or more is sellable, less sells at a loss', () => {
	assert.equal(classify(holding({}), quote(8), RENT).category, 'sellable');
	assert.equal(classify(holding({}), quote(7.99), RENT).category, 'loss');
});
test('freeze authority is a warning, not a category', () => {
	assert.equal(classify(holding({ info: { ...info, freezeAuthority: true } }), quote(10), RENT).category, 'sellable');
});
test('an unpriced token that sells is sellable', () => {
	assert.equal(classify(holding({ listUsd: null }), quote(5), RENT).category, 'sellable');
});

test('offensive names are caught without flagging innocent words', () => {
	assert.ok(isOffensive('Nigga Its Over'));
	assert.ok(isOffensive('10k shitter'));
	assert.ok(!isOffensive('Grape Coin'));
	assert.ok(!isOffensive('Scunthorpe Document'));
});
test('an address is found in a bare paste or an explorer link', () => {
	const a = '7CgG2UJ2WqirVGHKeRhBynQi5a2Tm9M7PtEmadrYepso';
	assert.equal(findAddress(` ${a} `), a);
	assert.equal(findAddress(`https://solscan.io/account/${a}?cluster=mainnet`), a);
	assert.equal(findAddress('hello world'), null);
});

import { actionFor, buildRows, totals } from '../src/lib/wallet/rows.js';

/** @param {Partial<import('../src/lib/types.js').MintAccounts>} [over] */
const accounts = (over) => ({ amountRaw: '1', lamports: 1_500_000, count: 1, blocked: null, ...over });
/** @param {Record<string, import('../src/lib/types.js').MintAccounts>} mints @returns {import('../src/lib/types.js').OwnerAccounts} */
const chain = (mints) => ({ solLamports: 1e9, mints, empty: { count: 2, lamports: 4_000_000 } });

test('only dead tokens with a closable account can be burned; cash is never sold', () => {
	const [dust, sellable, cash, frozen] = buildRows(
		[holding({ mint: 'd', plan: 'dust', listUsd: 0.01 }), holding({ mint: 's' }), holding({ mint: 'c', plan: 'cash' }), holding({ mint: 'f', plan: 'dust', listUsd: 0.01 })],
		{ s: quote(10) },
		RENT
	);
	const c = chain({ d: accounts(), f: accounts({ blocked: 'frozen' }) });
	assert.deepEqual(actionFor(dust, c), { action: 'close', why: null });
	assert.deepEqual(actionFor(dust, null), { action: null, why: 'loading' });
	assert.deepEqual(actionFor(frozen, c), { action: null, why: 'frozen' });
	assert.deepEqual(actionFor(sellable, c), { action: 'sell', why: null });
	assert.deepEqual(actionFor(cash, c), { action: null, why: 'cash' });
});
test('deposits come from the chain once read, blocked accounts give nothing, empty accounts count', () => {
	const rows = buildRows([holding({ mint: 'd', plan: 'dust', listUsd: 0.01 }), holding({ mint: 'f', plan: 'dust', listUsd: 0.01 })], {}, RENT);
	const t = totals(rows, 100, chain({ d: accounts(), f: accounts({ blocked: 'close_authority' }) }));
	assert.equal(t.closeable, 1);
	assert.equal(t.closeSol, 0.0015);
	assert.equal(t.emptyCount, 2);
	assert.equal(t.reclaimSol, 0.0055);
});
