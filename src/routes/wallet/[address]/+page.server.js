import { error } from '@sveltejs/kit';
import { loadHoldings } from '#lib/server/holdings.js';
import { ADDRESS_PATTERN } from '#lib/tokens.js';

// The wallet's holdings from CoinGecko, streamed: the page appears at once and fills in when CoinGecko answers.
// A failure arrives as `null` (not a rejected promise) and the page offers to try again.
// Exit quotes are fetched afterwards by the page, one by one.
/** @type {import('./$types').PageServerLoad} */
export function load({ params }) {
	if (!ADDRESS_PATTERN.test(params.address)) error(404, 'Not a Solana address');
	const report = loadHoldings(params.address).catch((e) => {
		console.error(e);
		return null;
	});
	return { wallet: params.address, report };
}
