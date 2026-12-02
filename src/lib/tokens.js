// Well-known Solana mints and the rent a token account locks up

export const SOL_MINT = 'So11111111111111111111111111111111111111112';
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const USDT_MINT = 'Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB';

/** Held as money: counted at their listed value without asking for a quote */
export const CASH_MINTS = new Set([SOL_MINT, USDC_MINT, USDT_MINT]);

/** Symbols scammers copy, with the one real mint for each. Another token using the symbol is an imitation. */
export const KNOWN_SYMBOLS = /** @type {Record<string, string>} */ ({
	SOL: SOL_MINT,
	WSOL: SOL_MINT,
	USDC: USDC_MINT,
	USDT: USDT_MINT,
	JUP: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
	BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
	WIF: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
	PYTH: 'HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3',
	JTO: 'jtojtomepa8beP8AuQc6eXt5FriJwfFMwQx2v2f9mCL',
	RAY: '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R'
});

export const LAMPORTS_PER_SOL = 1_000_000_000;
/** Rent-exempt deposit of a standard SPL token account (165 bytes), returned when the account is closed.
 * An estimate until the wallet's accounts are read on-chain: newer and Token-2022 accounts hold other amounts */
export const TOKEN_ACCOUNT_RENT_SOL = 0.00203928;

/** Solana addresses are 32–44 base58 characters */
export const ADDRESS_PATTERN = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

/** At most this many holdings are quoted per wallet, biggest listed value first */
export const MAX_QUOTES = 60;

/** Milliseconds between two quotes on the server (see server/jupiter.js), used for the time-left estimate */
export const QUOTE_GAP_MS = 650;

/**
 * Finds a Solana address in pasted text: a bare address or an explorer link (Solscan, Solana Explorer…)
 * @param {string} text
 * @returns {string | null}
 */
export function findAddress(text) {
	const words = text.trim().split(/[\s/?#=&]+/);
	return words.find((w) => ADDRESS_PATTERN.test(w)) ?? null;
}

/** @param {string} address */
export const shortAddress = (address) => `${address.slice(0, 4)}…${address.slice(-4)}`;

/** Slurs and strong profanity seen in token names. Matching names stay hidden until the reader asks for them. */
const OFFENSIVE = /nigg|\b(fag\w*|dick\w*|cock\w*|fap\w*|shit\w*|fuck\w*|porn\w*|nazi\w*|hitler|retard\w*|cunt\w*|puss(y|ies)|rape|rapist|kike)\b/i;

/** @param {string} text */
export const isOffensive = (text) => OFFENSIVE.test(text);
