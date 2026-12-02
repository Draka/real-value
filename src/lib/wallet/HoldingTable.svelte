<script>
	import { m } from '#lib/paraglide/messages.js';
	import HoldingRow from './HoldingRow.svelte';

	// The rows of one group. The header sticks to the top while its rows scroll by.
	// For the wallet's owner, a first column picks rows to sell or close.
	/** @type {{ rows: import('./rows.js').Row[], caption: string, select: import('#lib/cleanup/job.js').Select | null }} */
	let { rows, caption, select } = $props();
</script>

<table class="w-full border-separate border-spacing-0 text-left">
	<caption class="sr-only">{caption}</caption>
	<thead class="sticky top-0 z-10 bg-surface text-xs text-muted">
		<tr>
			{#if select}<th scope="col" class="w-8 border-b border-border py-2 font-medium"><span class="sr-only">{m.col_pick()}</span></th>{/if}
			<th scope="col" class="border-b border-border py-2 pr-3 font-medium">{m.col_token()}</th>
			<th scope="col" class="hidden border-b border-border py-2 pr-3 text-right font-medium md:table-cell">{m.col_amount()}</th>
			<th scope="col" class="border-b border-border py-2 pr-3 text-right font-medium">{m.col_list()}</th>
			<th scope="col" class="border-b border-border py-2 pr-3 text-right font-medium">{m.col_exit()}</th>
			<th scope="col" class="hidden border-b border-border py-2 text-right font-medium sm:table-cell">{m.col_gap()}</th>
		</tr>
	</thead>
	<tbody>
		{#each rows as row (row.holding.mint)}<HoldingRow {row} {select} />{/each}
	</tbody>
</table>
