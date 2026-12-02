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
