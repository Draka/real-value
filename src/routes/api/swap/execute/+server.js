import { error, json } from '@sveltejs/kit';
import { executeSwap } from '#lib/server/jupiter.js';

// POST /api/swap/execute { signedTransaction, requestId } → { ok, signature, outUsd, error }
/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	const body = await request.json().catch(() => ({}));
	const { signedTransaction, requestId } = body;
	if (typeof signedTransaction !== 'string' || typeof requestId !== 'string' || signedTransaction.length > 4000)
		error(400, 'signedTransaction and requestId are required');
	try {
		return json(await executeSwap(signedTransaction, requestId));
	} catch (e) {
		console.error(e);
		error(502, 'Jupiter could not land the swap');
	}
}
