<script>
	import { m } from '#lib/paraglide/messages.js';
	import { amount, percent, usd } from '#lib/format.js';
	import TokenCell from './TokenCell.svelte';

	// One token: listed value (CoinGecko), what selling it pays now (Jupiter) and the difference
	/** @type {{ row: import('./rows.js').Row }} */
	let { row } = $props();
	const { holding } = $derived(row);
	const counts = $derived(row.category === 'sellable' || row.category === 'loss');
	const gap = $derived(counts && row.exitUsd !== null && holding.listUsd ? row.exitUsd / holding.listUsd - 1 : null);
</script>

<tr class="align-top">
	<td class="border-b border-border py-2.5 pr-3"><TokenCell {row} /></td>
	<td class="hidden border-b border-border py-2.5 pr-3 text-right font-mono text-sm md:table-cell">{amount(holding.amount)}</td>
	<td class="border-b border-border py-2.5 pr-3 text-right font-mono text-sm">
		{#if holding.listUsd !== null}{usd(holding.listUsd)}{:else}<span class="text-muted">{m.row_no_price()}</span>{/if}
	</td>
	<td class="border-b border-border py-2.5 pr-3 text-right font-mono text-sm">
		{#if counts}<span class="font-semibold">{usd(row.exitUsd ?? 0)}</span>
		{:else if row.category === 'pending'}<span class="text-muted motion-safe:animate-pulse">…</span>
		{:else if row.exitUsd !== null}<span class="text-muted">{usd(row.exitUsd)}</span>
		{:else}<span class="text-muted">—</span>{/if}
	</td>
	<td class="hidden border-b border-border py-2.5 text-right font-mono text-sm sm:table-cell {gap !== null && gap < -0.2 ? 'text-warn' : 'text-muted'}">
		{gap !== null ? percent(gap) : ''}
	</td>
</tr>
