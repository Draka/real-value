<script>
	import { CircleCheck, CircleX, ExternalLink } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { amount, usd } from '#lib/format.js';
	import Modal from '#lib/ui/Modal.svelte';
	import { txUrl } from '#lib/url.js';
	import { tokenLabel } from '#lib/wallet/rows.js';
	import JobStatus from './JobStatus.svelte';
	import { MIN_SHARE } from './sell.js';

	// Selling the picked tokens for USDC: what each should pay, then one approval in the wallet, then what each paid
	/** @type {{ rows: import('#lib/wallet/rows.js').Row[], job: import('./job.js').Job | null, onstart: () => void, onclose: () => void }} */
	let { rows, job, onstart, onclose } = $props();
	const mine = $derived(job?.kind === 'sell' ? job : null);
	const list = $derived(mine ? mine.rows : rows);
	const total = $derived(list.reduce((sum, r) => sum + (r.exitUsd ?? 0), 0));
	const results = $derived(mine?.sell ?? null);
	const received = $derived((results ?? []).reduce((sum, r) => sum + (r.status === 'sold' ? (r.outUsd ?? 0) : 0), 0));
	const soldCount = $derived((results ?? []).filter((r) => r.status === 'sold').length);
	/** @param {string} mint */
	const resultFor = (mint) => results?.find((r) => r.mint === mint);
	/** @type {Record<string, () => string>} */
	const REASON = {
		no_route: m.sell_no_route,
		price_moved: m.sell_price_moved,
		rejected: m.sell_rejected,
		error: m.sell_error
	};
</script>

<Modal title={list.length === 1 ? m.sell_title_one() : m.sell_title({ count: list.length })} text={m.sell_text()} {onclose}>
	<div class="grid gap-4">
		<ul class="grid max-h-72 overflow-auto rounded-lg border border-border">
			{#each list as row (row.holding.mint)}
				{@const r = resultFor(row.holding.mint)}
				<li class="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0">
					<span class="min-w-0 flex-1">
						<span class="block truncate font-semibold">{tokenLabel(row)}</span>
						<span class="block font-mono text-xs text-muted">{amount(row.holding.amount)}</span>
					</span>
					{#if !r}
						<span class="font-mono text-sm">≈ {usd(row.exitUsd ?? 0)}</span>
					{:else if r.status === 'sold'}
						<span class="flex items-center gap-1.5 text-sm font-semibold text-good">
							<CircleCheck size={16} />{usd(r.outUsd ?? 0)}
						</span>
						{#if r.signature}
							<a href={txUrl(r.signature)} target="_blank" rel="noopener" aria-label={m.view_tx()} class="text-muted hover:text-text"><ExternalLink size={16} /></a>
						{/if}
					{:else}
						<span class="grid max-w-[60%] justify-items-end text-right text-sm text-muted">
							<span class="flex items-center gap-1.5"><CircleX size={16} class="shrink-0 {r.status === 'failed' ? 'text-bad' : ''}" />{REASON[r.reason ?? 'error']()}</span>
							{#if r.status === 'failed' && r.detail}<span class="line-clamp-2 text-xs">{r.detail}</span>{/if}
						</span>
					{/if}
				</li>
			{/each}
		</ul>

		{#if results}
			<p class="text-lg font-semibold">
				{soldCount ? m.sell_done({ count: soldCount, amount: usd(received) }) : m.sell_none()}
			</p>
			<button type="button" onclick={onclose} class="justify-self-end rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.done()}</button>
		{:else if mine?.running}
			<JobStatus step={mine.step} />
		{:else}
			<p class="flex items-baseline justify-between gap-3">
				<span>{m.sell_total()}</span><span class="font-mono text-lg font-semibold">≈ {usd(total)}</span>
			</p>
			<p class="text-sm text-muted">{m.sell_guard({ percent: Math.round((1 - MIN_SHARE) * 100) })}</p>
			<div class="flex justify-end gap-2">
				<button type="button" onclick={onclose} class="rounded-lg px-4 py-2 font-semibold hover:bg-sunken">{m.cancel()}</button>
				<button type="button" onclick={onstart} class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.sell_confirm()}</button>
			</div>
		{/if}
	</div>
</Modal>
