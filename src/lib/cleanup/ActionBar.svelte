<script>
	import { Flame, ArrowRightLeft } from '@lucide/svelte';
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { sol, usd } from '#lib/format.js';
	import { openModal } from '#lib/url.js';
	import { closeSolFor } from '#lib/wallet/rows.js';

	// Stays at the bottom while the owner picks: what selling the picked tokens pays, what closing gives back.
	// Each button opens its confirmation (?modal=sell, ?modal=close); nothing happens without it.
	/** @type {{ sell: import('#lib/wallet/rows.js').Row[], close: import('#lib/wallet/rows.js').Row[], emptyCount: number, chain: import('#lib/types.js').OwnerAccounts | null, chainFailed: boolean, busy: boolean, onreload: () => void }} */
	let { sell, close, emptyCount, chain, chainFailed, busy, onreload } = $props();

	const sellUsd = $derived(sell.reduce((sum, r) => sum + (r.exitUsd ?? 0), 0));
	const closeCount = $derived(close.length + emptyCount);
	const closeSol = $derived(close.reduce((sum, r) => sum + closeSolFor(r, chain), 0) + (emptyCount ? (chain?.empty.lamports ?? 0) / 1e9 : 0));
	const open = (/** @type {'sell' | 'close'} */ name) => goto(openModal(page.url, name), { reset: false });
</script>

<div class="sticky bottom-3 z-20 flex flex-wrap items-center gap-3 rounded-2xl bg-surface p-3 shadow-[0_10px_30px_-8px_rgb(0_0_0/0.35)]">
	{#if chainFailed}
		<p class="text-sm text-muted">
			{m.action_chain_failed()}
			<button type="button" onclick={onreload} class="font-semibold text-accent underline">{m.summary_retry()}</button>
		</p>
	{:else if !sell.length && !closeCount}
		<p class="px-1 text-sm text-muted">{m.action_pick()}</p>
	{/if}
	<div class="ml-auto flex flex-wrap gap-2">
		<button
			type="button"
			disabled={busy || !closeCount}
			onclick={() => open('close')}
			class="flex items-center gap-2 rounded-lg border border-border px-3 py-2 text-sm font-semibold enabled:hover:bg-sunken disabled:opacity-50"
		>
			<Flame size={16} class="text-reclaim" />
			{closeCount === 1 ? m.action_close_one() : m.action_close({ count: closeCount })}
			{#if closeCount}<span class="font-mono text-reclaim">+{sol(closeSol)} SOL</span>{/if}
		</button>
		<button
			type="button"
			disabled={busy || !sell.length}
			onclick={() => open('sell')}
			class="flex items-center gap-2 rounded-lg bg-accent px-3 py-2 text-sm font-semibold text-on-accent disabled:opacity-50"
		>
			<ArrowRightLeft size={16} />
			{sell.length === 1 ? m.action_sell_one() : m.action_sell({ count: sell.length })}
			{#if sell.length}<span class="font-mono">≈ {usd(sellUsd)}</span>{/if}
		</button>
	</div>
</div>
