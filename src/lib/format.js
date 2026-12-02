// Number formatting in the reader's language
import { getLocale } from '#lib/paraglide/runtime.js';

/** @param {number} n @returns {string} */
export function usd(n) {
	const abs = Math.abs(n);
	if (abs > 0 && abs < 0.0001) return `<${usd(0.0001)}`;
	const digits = abs >= 100 ? 0 : abs >= 1 || abs === 0 ? 2 : 4;
	return new Intl.NumberFormat(getLocale(), {
		style: 'currency',
		currency: 'USD',
		minimumFractionDigits: Math.min(digits, 2),
		maximumFractionDigits: digits
	}).format(n);
}

/** @param {number} n  a fraction: 0.25 → 25 %. Shows its sign, but never "-0 %" */
export function percent(n) {
	const rounded = Math.round(n * 100) / 100;
	return new Intl.NumberFormat(getLocale(), {
		style: 'percent',
		maximumFractionDigits: 0,
		signDisplay: 'exceptZero'
	}).format(rounded === 0 ? 0 : rounded);
}

/** A plain fraction without sign: 0.0089 → "0.9 %" @param {number} n */
export function share(n) {
	return new Intl.NumberFormat(getLocale(), { style: 'percent', maximumSignificantDigits: 2 }).format(n);
}

/** Token amounts: compact for big numbers, a few significant digits for small ones @param {number} n */
export function amount(n) {
	if (n !== 0 && Math.abs(n) < 0.0001) return '<0.0001';
	const opts = Math.abs(n) >= 1000 ? { notation: /** @type {const} */ ('compact'), maximumFractionDigits: 2 } : { maximumSignificantDigits: 4 };
	return new Intl.NumberFormat(getLocale(), opts).format(n);
}

/** @param {number} n */
export function sol(n) {
	return new Intl.NumberFormat(getLocale(), { maximumFractionDigits: 4 }).format(n);
}

/** Compact dollars for liquidity: $17.9K @param {number} n */
export function usdCompact(n) {
	return new Intl.NumberFormat(getLocale(), { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 }).format(n);
}
