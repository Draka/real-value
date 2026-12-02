import { error, json } from '@sveltejs/kit';
import { getSolPrice } from '#lib/server/coingecko.js';
import { quoteToUsdc } from '#lib/server/jupiter.js';
import { buildCloseTransactions, ownerAccounts } from '#lib/server/solana.js';
import { ADDRESS_PATTERN, TOKEN_ACCOUNT_RENT_SOL } from '#lib/tokens.js';

// POST /api/close { owner, mints, empty, check } → { batches, kept }
// Builds the transactions that burn what's left of `mints` and close their accounts (and the empty ones if `empty`).
// Last safety net before anything is burned: every mint in `check` is quoted again for its on-chain amount, and
// one that would still sell for more than the deposit is kept, not burned.
/** @type {import('./$types').RequestHandler} */
export async function POST({ request }) {
	const body = await request.json().catch(() => ({}));
	const owner = String(body.owner ?? '');
	/** @type {string[]} */
	const mints = Array.isArray(body.mints) ? body.mints.map(String) : [];
	const check = new Set(Array.isArray(body.check) ? body.check.map(String) : []);
	if (!ADDRESS_PATTERN.test(owner) || !mints.every((m) => ADDRESS_PATTERN.test(m))) error(400, 'owner and mints are required');

	try {
		/** @type {string[]} */
		const kept = [];
		const toCheck = mints.filter((m) => check.has(m));
		if (toCheck.length) {
			const [{ mints: held }, solPrice] = await Promise.all([ownerAccounts(owner), getSolPrice()]);
			const rentUsd = TOKEN_ACCOUNT_RENT_SOL * solPrice;
			for (const mint of toCheck) {
				const amountRaw = held[mint]?.amountRaw;
				if (!amountRaw) continue;
				const { exitUsd } = await quoteToUsdc(mint, amountRaw);
				if (exitUsd !== null && exitUsd >= rentUsd) kept.push(mint);
			}
		}
		const burn = mints.filter((m) => !kept.includes(m));
		const batches = await buildCloseTransactions(owner, burn, Boolean(body.empty));
		return json({ batches, kept });
	} catch (e) {
		console.error(e);
		error(502, 'Could not prepare the transactions');
	}
}
