import { error, json } from '@sveltejs/kit';
import { ownerAccounts } from '#lib/server/solana.js';
import { ADDRESS_PATTERN } from '#lib/tokens.js';

// GET /api/accounts?owner=… → what the wallet holds on-chain by mint, and its empty token accounts
/** @type {import('./$types').RequestHandler} */
export async function GET({ url }) {
	const owner = url.searchParams.get('owner') ?? '';
	if (!ADDRESS_PATTERN.test(owner)) error(400, 'owner is required');
	try {
		return json(await ownerAccounts(owner));
	} catch (e) {
		console.error(e);
		error(502, 'Could not read the wallet from Solana');
	}
}
