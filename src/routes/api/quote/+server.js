import { error, json } from '@sveltejs/kit';
import { quoteToUsdc } from '#lib/server/jupiter.js';
import { ADDRESS_PATTERN } from '#lib/tokens.js';

// GET /api/quote?mint=…&amount=… → { exitUsd, priceImpact }: what selling that amount for USDC pays right now
/** @type {import('./$types').RequestHandler} */
export async function GET({ url }) {
	const mint = url.searchParams.get('mint') ?? '';
	const amount = url.searchParams.get('amount') ?? '';
	if (!ADDRESS_PATTERN.test(mint) || !/^\d{1,30}$/.test(amount)) error(400, 'mint and amount are required');
	try {
		return json(await quoteToUsdc(mint, amount));
	} catch (e) {
		console.error(e);
		error(502, 'Quote failed');
	}
}
