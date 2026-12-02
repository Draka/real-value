import { error, json } from '@sveltejs/kit';
import { orderToUsdc } from '#lib/server/jupiter.js';
import { ADDRESS_PATTERN } from '#lib/tokens.js';

// GET /api/swap/order?mint=…&amount=…&taker=… → an unsigned swap to USDC for the taker's wallet to sign
/** @type {import('./$types').RequestHandler} */
export async function GET({ url }) {
	const mint = url.searchParams.get('mint') ?? '';
	const amount = url.searchParams.get('amount') ?? '';
	const taker = url.searchParams.get('taker') ?? '';
	if (!ADDRESS_PATTERN.test(mint) || !ADDRESS_PATTERN.test(taker) || !/^\d{1,30}$/.test(amount))
		error(400, 'mint, amount and taker are required');
	try {
		return json(await orderToUsdc(mint, amount, taker));
	} catch (e) {
		console.error(e);
		error(502, 'Jupiter could not build the swap');
	}
}
