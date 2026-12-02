// Builds the wallet view from CoinGecko: what the wallet holds, what it is listed at, what CoinGecko knows about
// each token, and which holdings are worth asking Jupiter about (anything listed below its account deposit is dust
// already; very large wallets get the biggest holdings quoted).
import { getSolPrice, getTokenInfo, getWalletBalances } from './coingecko.js';
import { mapLimit } from './limit.js';
import { CASH_MINTS, KNOWN_SYMBOLS, MAX_QUOTES, SOL_MINT, TOKEN_ACCOUNT_RENT_SOL } from '#lib/tokens.js';

/**
 * @param {string} wallet
 * @returns {Promise<{ holdings: import('#lib/types.js').Holding[], solPrice: number, rentUsd: number }>}
 */
export async function loadHoldings(wallet) {
	const [balances, solPrice] = await Promise.all([getWalletBalances(wallet), getSolPrice()]);
	const rentUsd = TOKEN_ACCOUNT_RENT_SOL * solPrice;

	const holdings = merge(balances.map((b) => toHolding(b, rentUsd)));
	const toQuote = holdings
		.filter((h) => h.plan === 'quote')
		.sort((a, b) => (b.listUsd ?? -1) - (a.listUsd ?? -1));
	toQuote.slice(MAX_QUOTES).forEach((h) => (h.plan = 'skipped'));

	const toCheck = [...holdings.filter((h) => h.plan === 'cash'), ...toQuote.slice(0, MAX_QUOTES)];
	const infos = await mapLimit(toCheck, 8, (h) => getTokenInfo(h.mint));
	toCheck.forEach((h, i) => (h.info = infos[i]));

	return { holdings, solPrice, rentUsd };
}

/**
 * @param {import('#lib/types.js').CgBalance} b
 * @param {number} rentUsd
 * @returns {import('#lib/types.js').Holding}
 */
function toHolding(b, rentUsd) {
	const mint = b.token_type === 'native' ? SOL_MINT : b.address;
	const amount = b.balance !== null ? Number(b.balance) : Number(b.balance_raw) / 10 ** b.decimals;
	const listUsd = b.value_usd !== null ? Number(b.value_usd) : null;
	const symbol = b.symbol ?? '';
	const known = KNOWN_SYMBOLS[symbol.toUpperCase()];
	/** @type {import('#lib/types.js').Holding['plan']} */
	let plan = 'quote';
	if (CASH_MINTS.has(mint) && listUsd !== null) plan = 'cash';
	else if (listUsd !== null && listUsd < rentUsd) plan = 'dust';
	return {
		mint,
		symbol,
		name: b.name ?? '',
		coinId: b.coingecko_coin_id,
		imitates: known && known !== mint ? symbol.toUpperCase() : null,
		amount,
		amountRaw: b.balance_raw,
		listUsd,
		reserveUsd: b.total_reserve_in_usd !== null ? Number(b.total_reserve_in_usd) : null,
		info: null,
		plan
	};
}

/**
 * Native SOL and wrapped SOL share a mint: show them as one SOL line
 * @param {import('#lib/types.js').Holding[]} holdings
 */
function merge(holdings) {
	/** @type {Map<string, import('#lib/types.js').Holding>} */
	const byMint = new Map();
	for (const h of holdings) {
		const seen = byMint.get(h.mint);
		if (!seen) byMint.set(h.mint, h);
		else {
			seen.amount += h.amount;
			seen.listUsd = (seen.listUsd ?? 0) + (h.listUsd ?? 0);
			seen.amountRaw = String(BigInt(seen.amountRaw) + BigInt(h.amountRaw));
		}
	}
	return [...byMint.values()];
}
