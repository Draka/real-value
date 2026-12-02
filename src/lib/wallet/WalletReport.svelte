<script>
	import { untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ActionBar from '#lib/cleanup/ActionBar.svelte';
	import CloseModal from '#lib/cleanup/CloseModal.svelte';
	import { closeAccounts } from '#lib/cleanup/close.js';
	import Receipt from '#lib/cleanup/Receipt.svelte';
	import SellModal from '#lib/cleanup/SellModal.svelte';
	import { sellTokens } from '#lib/cleanup/sell.js';
	import { connection } from '#lib/connect/wallets.svelte.js';
	import { closeModal } from '#lib/url.js';
	import EmptyAccounts from './EmptyAccounts.svelte';
	import HoldingGroup from './HoldingGroup.svelte';
	import Method from './Method.svelte';
	import { createQuotes } from './quotes.js';
	import { actionFor, buildRows, groupRows, totals } from './rows.js';
	import Summary from './Summary.svelte';

	// The report for one wallet: CoinGecko's data comes in `report`; Jupiter quotes fill in one by one; the wallet's
	// token accounts are read on-chain for the real deposits. When the connected wallet is this one, its owner can
	// pick tokens to sell and dead accounts to close, confirm in a modal (?modal=sell, ?modal=close) and sign.
	/** @type {{ wallet: string, report: { holdings: import('#lib/types.js').Holding[], solPrice: number, rentUsd: number } }} */
	let { wallet, report } = $props();

	/** @type {Record<string, import('#lib/types.js').Quote | null>} */
	let quotes = $state({});
	/** @type {ReturnType<typeof createQuotes> | undefined} */
	let runner;
	$effect(() =>
		untrack(() => {
			runner = createQuotes(report.holdings, (mint, quote) => {
				if (quote === undefined) delete quotes[mint];
				else quotes[mint] = quote;
			});
			return runner.stop;
		})
	);

	let chain = $state(/** @type {import('#lib/types.js').OwnerAccounts | null} */ (null));
	let chainFailed = $state(false);
	async function loadChain() {
		chainFailed = false;
		const res = await fetch(`/api/accounts?owner=${wallet}`).catch(() => null);
		if (res?.ok) chain = await res.json();
		else chainFailed = true;
	}
	$effect(() => untrack(() => void loadChain()));

	/** What's been sold or closed in this visit, by mint; those rows leave the report */
	/** @type {Record<string, { kind: 'sold' | 'closed', signature: string | null, outUsd: number | null }>} */
	let done = $state({});
	/** @type {{ count: number, sol: number, usd: number, closed: number, signatures: string[] }} */
	let receipt = $state({ count: 0, sol: 0, usd: 0, closed: 0, signatures: [] });

	const rows = $derived(buildRows(report.holdings.filter((h) => !done[h.mint]), quotes, report.rentUsd));
	const groups = $derived(groupRows(rows));
	const t = $derived(totals(rows, report.solPrice, chain));
	const retry = () => runner?.retry(rows.filter((r) => r.category === 'failed').map((r) => r.holding));

	// Picking: Sellable tokens start picked, everything else starts unpicked; a click overrides either way
	const owner = $derived(connection.address === wallet);
	/** @type {SvelteMap<string, boolean>} */
	const picked = new SvelteMap();
	let closeEmpty = $state(true);
	/** @param {import('./rows.js').Row} row */
	function isPicked(row) {
		const { action } = actionFor(row, chain);
		if (!action) return false;
		return picked.get(row.holding.mint) ?? (action === 'sell' && row.category === 'sellable');
	}
	/** @param {import('./rows.js').Row[]} list @param {boolean} on */
	const pick = (list, on) => list.forEach((r) => picked.set(r.holding.mint, on));
	const select = $derived(owner ? { chain, isPicked, pick } : null);

	const toSell = $derived(rows.filter((r) => actionFor(r, chain).action === 'sell' && isPicked(r)));
	const toClose = $derived(rows.filter((r) => actionFor(r, chain).action === 'close' && isPicked(r)));
	const emptyCount = $derived(closeEmpty ? (chain?.empty.count ?? 0) : 0);

	/** The cleanup running or just finished; lives here so closing the modal mid-way loses nothing */
	let job = $state(/** @type {import('#lib/cleanup/job.js').Job | null} */ (null));

	async function sell() {
		const items = toSell.map((r) => ({
			mint: r.holding.mint,
			amountRaw: chain?.mints[r.holding.mint]?.amountRaw ?? r.holding.amountRaw,
			expectUsd: r.exitUsd ?? 0
		}));
		job = { kind: 'sell', rows: [...toSell], empty: 0, running: true, step: null, sell: null, close: null };
		const results = await sellTokens(items, wallet, (step) => job && (job.step = step));
		for (const r of results) {
			if (r.status !== 'sold') continue;
			done[r.mint] = { kind: 'sold', signature: r.signature, outUsd: r.outUsd };
			receipt.usd += r.outUsd ?? 0;
			receipt.count += 1;
			if (r.signature) receipt.signatures.push(r.signature);
		}
		Object.assign(/** @type {import('#lib/cleanup/job.js').Job} */ (job), { running: false, sell: results });
		loadChain();
	}

	async function close() {
		const rowsNow = [...toClose];
		const request = {
			owner: wallet,
			mints: rowsNow.map((r) => r.holding.mint),
			// Honeypots are burned without asking the market again: a quote for one is a trap, not a price
			check: rowsNow.filter((r) => r.reason !== 'honeypot').map((r) => r.holding.mint),
			empty: emptyCount > 0
		};
		job = { kind: 'close', rows: rowsNow, empty: request.empty ? emptyCount : 0, running: true, step: null, sell: null, close: null };
		const result = await closeAccounts(request, (step) => job && (job.step = step));
		for (const b of result.batches) {
			if (b.status !== 'confirmed') continue;
			for (const mint of b.mints) if (mint) done[mint] = { kind: 'closed', signature: b.signature, outUsd: null };
			receipt.sol += b.lamports / 1e9;
			receipt.closed += b.accounts;
			if (b.signature) receipt.signatures.push(b.signature);
		}
		Object.assign(/** @type {import('#lib/cleanup/job.js').Job} */ (job), { running: false, close: result });
		loadChain();
	}

	const modal = $derived(owner ? page.url.searchParams.get('modal') : null);
	function dismiss() {
		if (job && !job.running) job = null;
		goto(closeModal(page.url), { replace: true, reset: false });
	}
</script>

<Receipt {receipt} />
<Summary {t} {owner} onretry={retry} />
<Method />
{#each groups as group (group.category)}
	<HoldingGroup {group} solPrice={report.solPrice} {chain} {select} onretry={retry} />
{/each}
{#if t.emptyCount > 0}
	<EmptyAccounts count={t.emptyCount} sol={t.emptySol} solPrice={report.solPrice} {owner} bind:checked={closeEmpty} />
{/if}
{#if owner}
	<ActionBar sell={toSell} close={toClose} {emptyCount} {chain} {chainFailed} onreload={loadChain} busy={job?.running ?? false} />
{/if}

{#if modal === 'sell' && (toSell.length || job?.kind === 'sell')}
	<SellModal rows={toSell} {job} onstart={sell} onclose={dismiss} />
{:else if modal === 'close' && (toClose.length || emptyCount || job?.kind === 'close')}
	<CloseModal rows={toClose} {emptyCount} {chain} solPrice={report.solPrice} {job} onstart={close} onclose={dismiss} />
{/if}
