<script>
	import { m } from '#lib/paraglide/messages.js';
	import { sol, usd } from '#lib/format.js';
	import { TOKEN_ACCOUNT_RENT_SOL } from '#lib/tokens.js';
	import HoldingTable from './HoldingTable.svelte';

	// One category of holdings: what it means in plain words, how many, what they add up to, and the rows.
	// Groups you can't sell from fold away; what they're worth is the SOL their accounts give back.
	/** @type {{ group: import('./rows.js').Group, solPrice: number, onretry: () => void }} */
	let { group, solPrice, onretry } = $props();

	/** @type {Record<import('#lib/types.js').Category, { title: () => string, text: () => string, dot: string }>} */
	const TEXT = {
		pending: { title: m.group_pending, text: m.group_pending_text, dot: 'bg-sunken' },
		failed: { title: m.group_failed, text: m.group_failed_text, dot: 'bg-bad' },
		sellable: { title: m.group_sellable, text: m.group_sellable_text, dot: 'bg-good' },
		loss: { title: m.group_loss, text: m.group_loss_text, dot: 'bg-warn' },
		cant_sell: { title: m.group_cant_sell, text: m.group_cant_sell_text, dot: 'bg-reclaim' },
		dust: { title: m.group_dust, text: m.group_dust_text, dot: 'bg-reclaim' },
		skipped: { title: m.group_skipped, text: m.group_skipped_text, dot: 'bg-sunken' }
	};
	const { title, text, dot } = $derived(TEXT[group.category]);
	const closes = $derived(group.category === 'cant_sell' || group.category === 'dust');
	const folds = $derived(closes || group.category === 'skipped');
	const closeSol = $derived(group.rows.length * TOKEN_ACCOUNT_RENT_SOL);
	const id = $derived(`group-${group.category}`);
	const count = $derived(group.rows.length === 1 ? m.group_count_one() : m.group_count({ count: group.rows.length }));
</script>

<section aria-labelledby={id} class="grid gap-3 rounded-2xl bg-surface p-4 sm:p-5">
	<header class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
		<span class="size-2.5 shrink-0 self-center rounded-full {dot}"></span>
		<h2 {id} class="text-lg font-semibold">{title()}</h2>
		<span class="text-sm text-muted">{count}</span>
		<span class="ml-auto font-mono font-semibold">
			{#if closes}<span class="text-reclaim">+{sol(closeSol)} SOL · {usd(closeSol * solPrice)}</span>
			{:else if group.category === 'sellable' || group.category === 'loss'}{usd(group.subtotalUsd)}{/if}
		</span>
		<p class="w-full text-sm text-muted">{text()}</p>
		{#if group.category === 'failed'}
			<button type="button" onclick={onretry} class="text-sm font-semibold text-accent underline">{m.summary_retry()}</button>
		{/if}
	</header>
	{#if folds}
		<details class="disclosure">
			<summary class="text-sm font-semibold">{count}</summary>
			<HoldingTable rows={group.rows} caption={title()} />
		</details>
	{:else}
		<HoldingTable rows={group.rows} caption={title()} />
	{/if}
</section>
