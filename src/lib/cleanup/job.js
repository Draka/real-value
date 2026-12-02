// The cleanup the owner started: what it works on, where it is, and what came of it

/**
 * @typedef {object} Job
 * @property {'sell' | 'close'} kind
 * @property {import('#lib/wallet/rows.js').Row[]} rows  the tokens picked when it started
 * @property {number} empty  empty accounts it closes too
 * @property {boolean} running
 * @property {{ phase: 'orders' | 'prepare' | 'sign' | 'send' | 'confirm', done: number, total: number } | null} step
 * @property {import('./sell.js').SellResult[] | null} sell
 * @property {import('./close.js').CloseResult | null} close
 */

/**
 * @typedef {object} Select  how rows are picked for a cleanup; null when the page isn't the connected wallet
 * @property {import('#lib/types.js').OwnerAccounts | null} chain
 * @property {(row: import('#lib/wallet/rows.js').Row) => boolean} isPicked
 * @property {(rows: import('#lib/wallet/rows.js').Row[], on: boolean) => void} pick
 */

export {};
