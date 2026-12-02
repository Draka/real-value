<script>
	import { m } from '#lib/paraglide/messages.js';
	import { amount, percent, usd } from '#lib/format.js';
	import { actionFor, tokenLabel } from './rows.js';
	import TokenCell from './TokenCell.svelte';

	// One token: listed value (CoinGecko), what selling it pays now (Jupiter) and the difference.
	// For the owner, a checkbox picks it to sell or close; when it can't be closed, a line says why.
	/** @type {{ row: import('./rows.js').Row, select: import('#lib/cleanup/job.js').Select | null }} */
	let { row, select } = $props();
	const act = $derived(select ? actionFor(row, select.chain) : null);
	/** @type {Record<string, () => string>} */
	const WHY = { frozen: m.why_frozen, close_authority: m.why_close_authority, withheld_fees: m.why_withheld_fees, no_account: m.why_no_account };
	const why = $derived(act?.why ? WHY[act.why]?.() : undefined);
	const { holding } = $derived(row);
	const counts = $derived(row.category === 'sellable' || row.category === 'loss');
	const gap = $derived(counts && row.exitUsd !== null && holding.listUsd ? row.exitUsd / holding.listUsd - 1 : null);
</script>

<tr class="align-top">
	{#if select}
		<td class="border-b border-border py-2.5">
			{#if act?.action || act?.why === 'loading'}
				<input
					type="checkbox"
					class="mt-1 size-4"
					aria-label={act.action === 'close' ? m.pick_close({ token: tokenLabel(row) }) : m.pick_sell({ token: tokenLabel(row) })}
					disabled={!act.action}
					checked={select.isPicked(row)}
					onchange={(e) => select.pick([row], e.currentTarget.checked)}
				/>
			{/if}
		</td>
	{/if}
	<td class="border-b border-border py-2.5 pr-3">
		<TokenCell {row} />
		{#if why}<p class="mt-1 pl-8.5 text-xs text-muted">{why}</p>{/if}
	</td>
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
