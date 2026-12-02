// Shared JSDoc types

/**
 * One holding as returned by CoinGecko's wallet balances endpoint.
 * @typedef {object} CgBalance
 * @property {string} address
 * @property {'native' | 'spl'} token_type
 * @property {string | null} name
 * @property {string | null} symbol
 * @property {number} decimals
 * @property {string | null} coingecko_coin_id
 * @property {string} balance_raw
 * @property {string | null} balance
 * @property {string | null} price_usd
 * @property {string | null} value_usd
 * @property {string | null} total_reserve_in_usd
 */

/**
 * What CoinGecko knows about a token beyond its price.
 * @typedef {object} TokenInfo
 * @property {boolean} freezeAuthority
 * @property {boolean} honeypot
 * @property {string | null} image
 * @property {number | null} holders
 */

/**
 * A holding ready for the page.
 * @typedef {object} Holding
 * @property {string} mint
 * @property {string} symbol
 * @property {string} name
 * @property {string | null} coinId      CoinGecko coin id; null for tokens CoinGecko hasn't listed (unverified)
 * @property {string | null} imitates    the well-known symbol this token copies, if it isn't the real one
 * @property {number} amount
 * @property {string} amountRaw
 * @property {number | null} listUsd     CoinGecko price × amount
 * @property {number | null} reserveUsd  liquidity across the token's pools, per CoinGecko
 * @property {TokenInfo | null} info
 * @property {'cash' | 'quote' | 'dust' | 'skipped'} plan
 *   cash: SOL and major stablecoins, exit = listed · quote: ask Jupiter · dust: listed below the account deposit,
 *   no quote needed · skipped: beyond the quote limit for very large wallets
 */

/**
 * @typedef {object} Quote
 * @property {number | null} exitUsd      USDC received for the whole amount; null when no market will buy it
 * @property {number | null} priceImpact  fraction, 0.05 = 5 %
 */

/**
 * @typedef {'sellable' | 'loss' | 'cant_sell' | 'dust' | 'pending' | 'failed' | 'skipped'} Category
 */

/**
 * A swap to USDC built by Jupiter for the connected wallet, waiting for its signature.
 * @typedef {object} Order
 * @property {string} mint
 * @property {string | null} transaction  base64, unsigned; null when it can't be built (see error)
 * @property {string | null} requestId    hand back to /execute
 * @property {number | null} outUsd       USDC expected
 * @property {number | null} minUsd       USDC guaranteed: less than this and the swap fails instead
 * @property {string | null} error
 */

/**
 * @typedef {object} Execution
 * @property {boolean} ok
 * @property {string | null} signature
 * @property {number | null} outUsd  USDC received
 * @property {string | null} error
 */

/**
 * The connected wallet's token accounts for one mint, read on-chain.
 * @typedef {object} MintAccounts
 * @property {string} amountRaw  total across its accounts
 * @property {number} lamports   rent the accounts hold, given back when closed
 * @property {number} count
 * @property {'frozen' | 'close_authority' | 'withheld_fees' | null} blocked  why they can't be closed
 */

/**
 * @typedef {object} OwnerAccounts
 * @property {number} solLamports  SOL to pay network fees with
 * @property {Record<string, MintAccounts>} mints  accounts holding a balance, by mint
 * @property {{ count: number, lamports: number }} empty  accounts with nothing left in them
 */

/**
 * A transaction that burns what's left and closes accounts, for the wallet to sign and send.
 * @typedef {object} CloseBatch
 * @property {string} transaction  base64, unsigned
 * @property {string[]} mints      mints whose accounts it closes ('' for empty accounts)
 * @property {number} accounts
 * @property {number} lamports     SOL (in lamports) it gives back
 */

/**
 * What became of one transaction.
 * @typedef {object} TxResult
 * @property {'confirmed' | 'failed'} status
 * @property {string | null} signature
 * @property {string | null} error
 */

export {};
