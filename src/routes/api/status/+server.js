import { error, json } from '@sveltejs/kit';
import { signatureStatuses } from '#lib/server/solana.js';

// GET /api/status?signatures=a,b → ['confirmed' | 'failed' | null, …] in the same order
/** @type {import('./$types').RequestHandler} */
export async function GET({ url }) {
	const signatures = (url.searchParams.get('signatures') ?? '').split(',').filter(Boolean);
	if (!signatures.length || signatures.length > 256 || !signatures.every((s) => /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(s)))
		error(400, 'signatures are required');
	try {
		return json(await signatureStatuses(signatures));
	} catch (e) {
		console.error(e);
		error(502, 'Could not read the transactions from Solana');
	}
}
