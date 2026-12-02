<script>
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { connection } from '#lib/connect/wallets.svelte.js';
	import { sol, usd } from '#lib/format.js';
	import { openModal, walletPath } from '#lib/url.js';
	import ValueBar from './ValueBar.svelte';

	// What the wallet says against what can really be recovered: selling what sells plus closing dead accounts.
	// The listed value is struck through only once every price check is in. Empty token accounts count too: their
	// deposit comes back without burning anything.
	/** @type {{ t: ReturnType<typeof import('./rows.js').totals>, owner: boolean, onretry: () => void }} */
	let { t, owner, onretry } = $props();
	const unreal = $derived(Math.max(0, t.listUsd - t.sellUsd));
</script>

<section data-quoting={!t.done} class="grid gap-5 rounded-2xl bg-surface p-6 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]">
	<div class="grid gap-1">
		<p class="text-lg text-muted">
			{m.summary_says()}
			{#if t.done && t.recoverUsd < t.listUsd}<s class="font-mono font-semibold decoration-2">{usd(t.listUsd)}</s>
			{:else}<span class="font-mono font-semibold">{usd(t.listUsd)}</span>{/if}
		</p>
		<p class="text-3xl font-semibold tracking-tight sm:text-4xl">
			{m.summary_recover()}
			{#if !t.done}<span class="text-xl font-normal text-muted">{m.summary_at_least()}</span>{/if}
			<span class="font-mono text-good">{usd(t.recoverUsd)}</span>
		</p>
	</div>

	<ValueBar listUsd={t.listUsd} sellUsd={t.sellUsd} reclaimUsd={t.reclaimUsd} />

	<ul class="grid gap-3 sm:grid-cols-2">
		<li class="flex items-baseline gap-2">
			<span class="size-2.5 shrink-0 rounded-full bg-good"></span>
			<span>{t.sellCount === 1 ? m.summary_sell_one() : m.summary_sell({ count: t.sellCount })}</span>
			<span class="ml-auto font-mono font-semibold">{usd(t.sellUsd)}</span>
		</li>
		<li class="flex flex-wrap items-baseline gap-x-2">
			<span class="size-2.5 shrink-0 rounded-full bg-reclaim"></span>
			<span>{t.closeable === 1 ? m.summary_close_one() : m.summary_close({ count: t.closeable })}</span>
			<span class="ml-auto font-mono font-semibold">{usd(t.closeUsd)}</span>
			<span class="w-full pl-[1.125rem] text-sm text-muted">{m.summary_close_sol({ sol: sol(t.closeSol) })}</span>
		</li>
		{#if t.emptyCount > 0}
			<li class="flex flex-wrap items-baseline gap-x-2 sm:col-start-2">
				<span class="size-2.5 shrink-0 rounded-full bg-reclaim"></span>
				<span>{t.emptyCount === 1 ? m.summary_empty_one() : m.summary_empty({ count: t.emptyCount })}</span>
				<span class="ml-auto font-mono font-semibold">{usd(t.emptyUsd)}</span>
				<span class="w-full pl-[1.125rem] text-sm text-muted">{m.summary_close_sol({ sol: sol(t.emptySol) })}</span>
			</li>
		{/if}
	</ul>

	<div role="status" class="grid gap-2 text-sm">
		{#if !t.done}
			<p class="text-muted">{m.summary_quoting({ done: t.quotesDone, total: t.quotesTotal, seconds: t.secondsLeft })}</p>
			<div class="h-1 overflow-hidden rounded-full bg-sunken">
				<div class="h-full bg-accent transition-[width] duration-300" style:width="{(t.quotesDone / Math.max(1, t.quotesTotal)) * 100}%"></div>
			</div>
		{:else if unreal > 0.005}
			<p class="text-muted">{m.summary_unreal({ amount: usd(unreal) })}</p>
		{/if}
		{#if t.failed > 0}
			<p class="flex items-center gap-2">
				{m.summary_failed({ count: t.failed })}
				<button type="button" onclick={onretry} class="font-semibold text-accent underline">{m.summary_retry()}</button>
			</p>
		{/if}
	</div>

	{#if !connection.address}
		<a href={openModal(page.url, 'connect')} class="justify-self-start text-sm font-semibold text-accent underline">{m.summary_connect()}</a>
	{:else if !owner}
		<p class="text-sm text-muted">
			{m.summary_not_yours()}
			<a href={walletPath(connection.address)} class="font-semibold text-accent underline">{m.summary_go_yours()}</a>
		</p>
	{/if}
</section>
