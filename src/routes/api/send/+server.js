import { error, json } from '@sveltejs/kit';
import { sendTransaction } from '#lib/server/solana.js';

// POST /api/send { transaction } → { signature } | { error }: sends a transaction the wallet signed
/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	const body = await request.json().catch(() => ({}));
	const { transaction } = body;
	if (typeof transaction !== 'string' || transaction.length > 2000 || !/^[A-Za-z0-9+/=]+$/.test(transaction))
		error(400, 'transaction is required');
	try {
		return json({ signature: await sendTransaction(transaction), error: null });
	} catch (e) {
		// Preflight refused it: say why, the client shows it next to the transaction
		const message = e instanceof Error ? e.message : String(e);
		console.error(message);
		return json({ signature: null, error: message.slice(0, 300) });
	}
}
