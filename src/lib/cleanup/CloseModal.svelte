<script>
	import { CircleCheck, CircleX, ExternalLink, TriangleExclamationPoint } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { amount, sol, usd } from '#lib/format.js';
	import Modal from '#lib/ui/Modal.svelte';
	import { txUrl } from '#lib/url.js';
	import { closeSolFor, tokenLabel } from '#lib/wallet/rows.js';
	import { ACCOUNTS_PER_TX, FEE_LAMPORTS } from './close.js';
	import JobStatus from './JobStatus.svelte';

	// Closing the picked dead accounts (burning what's left in them first) and the empty ones. Burning can't be
	// undone, so it asks for a tick that says so; the server prices each token again and keeps any that still sells.
	/** @type {{ rows: import('#lib/wallet/rows.js').Row[], emptyCount: number, chain: import('#lib/types.js').OwnerAccounts | null, solPrice: number, job: import('./job.js').Job | null, onstart: () => void, onclose: () => void }} */
	let { rows, emptyCount, chain, solPrice, job, onstart, onclose } = $props();
	const mine = $derived(job?.kind === 'close' ? job : null);
	const list = $derived(mine ? mine.rows : rows);
	const empty = $derived(mine ? mine.empty : emptyCount);
	const accounts = $derived(list.reduce((sum, r) => sum + (chain?.mints[r.holding.mint]?.count ?? 1), 0) + empty);
	const backSol = $derived(list.reduce((sum, r) => sum + closeSolFor(r, chain), 0) + (empty ? (chain?.empty.lamports ?? 0) / 1e9 : 0));
	const feeLamports = $derived(Math.ceil(accounts / ACCOUNTS_PER_TX) * FEE_LAMPORTS);
	const short = $derived(chain ? chain.solLamports < feeLamports : false);
	let understood = $state(false);
	const result = $derived(mine?.close ?? null);
	const confirmed = $derived((result?.batches ?? []).filter((b) => b.status === 'confirmed'));
	const gotSol = $derived(confirmed.reduce((sum, b) => sum + b.lamports, 0) / 1e9);
	const kept = $derived(new Set(result?.kept ?? []));
	/** @param {string | null} error */
	const failure = (error) =>
		error === 'failed_onchain' ? m.close_failed_onchain() : error === 'not_confirmed' ? m.close_not_confirmed() : m.close_refused();
</script>

<Modal title={accounts === 1 ? m.close_title_one() : m.close_title({ count: accounts })} text={m.close_text()} {onclose}>
	<div class="grid gap-4">
		{#if list.length || empty}
			<ul class="grid max-h-60 overflow-auto rounded-lg border border-border">
				{#each list as row (row.holding.mint)}
					<li class="flex items-center gap-3 border-b border-border px-3 py-2 last:border-b-0">
						<span class="min-w-0 flex-1">
							<span class="block truncate font-semibold">{tokenLabel(row)}</span>
							<span class="block font-mono text-xs text-muted">
								{m.close_burns({ amount: amount(row.holding.amount) })} · {row.exitUsd !== null ? m.close_sells_for({ amount: usd(row.exitUsd) }) : m.close_no_market()}
							</span>
						</span>
						{#if kept.has(row.holding.mint)}<span class="text-sm text-muted">{m.close_kept()}</span>
						{:else}<span class="font-mono text-sm text-reclaim">+{sol(closeSolFor(row, chain))}</span>{/if}
					</li>
				{/each}
				{#if empty}
					<li class="flex items-center gap-3 px-3 py-2">
						<span class="flex-1 font-semibold">{empty === 1 ? m.empty_count_one() : m.empty_count({ count: empty })}</span>
						<span class="font-mono text-sm text-reclaim">+{sol((chain?.empty.lamports ?? 0) / 1e9)}</span>
					</li>
				{/if}
			</ul>
		{/if}

		{#if result}
			{#if result.rejected}
				<p>{m.close_rejected()}</p>
			{:else if result.error}
				<p class="flex items-center gap-2 text-bad"><CircleX size={18} />{m.close_error()}</p>
			{:else}
				<p class="text-lg font-semibold">{confirmed.length ? m.close_done({ sol: sol(gotSol), amount: usd(gotSol * solPrice) }) : m.close_none()}</p>
				<ul class="grid gap-1 text-sm">
					{#each result.batches as batch, i (i)}
						<li class="flex items-center gap-2">
							{#if batch.status === 'confirmed'}<CircleCheck size={16} class="shrink-0 text-good" />{:else}<CircleX size={16} class="shrink-0 text-bad" />{/if}
							<span>{m.close_batch({ count: batch.accounts })}</span>
							<span class="text-muted">{batch.status === 'confirmed' ? `+${sol(batch.lamports / 1e9)} SOL` : failure(batch.error)}</span>
							{#if batch.signature}
								<a href={txUrl(batch.signature)} target="_blank" rel="noopener" aria-label={m.view_tx()} class="ml-auto text-muted hover:text-text"><ExternalLink size={16} /></a>
							{/if}
						</li>
					{/each}
				</ul>
				{#if kept.size}<p class="text-sm text-muted">{m.close_kept_text({ count: kept.size })}</p>{/if}
			{/if}
			<button type="button" onclick={onclose} class="justify-self-end rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.done()}</button>
		{:else if mine?.running}
			<JobStatus step={mine.step} />
		{:else}
			<p class="flex items-baseline justify-between gap-3">
				<span>{m.close_total()}</span>
				<span class="font-mono text-lg font-semibold text-reclaim">≈ +{sol(backSol)} SOL <span class="text-sm font-normal text-muted">{usd(backSol * solPrice)}</span></span>
			</p>
			<p class="text-sm text-muted">{m.close_fees({ sol: sol(feeLamports / 1e9) })}</p>
			{#if short}
				<p class="flex items-start gap-2 rounded-lg bg-sunken px-3 py-2.5 text-sm"><TriangleExclamationPoint size={16} class="mt-0.5 shrink-0 text-warn" />{m.close_short({ sol: sol(feeLamports / 1e9) })}</p>
			{/if}
			{#if list.length}
				<div class="grid gap-2 rounded-lg bg-sunken px-3 py-3 text-sm">
					<p class="flex items-start gap-2 font-semibold"><TriangleExclamationPoint size={16} class="mt-0.5 shrink-0 text-warn" />{m.close_warning()}</p>
					<p class="text-muted">{m.close_check()}</p>
					<label class="flex items-center gap-2 font-semibold">
						<input type="checkbox" class="size-4" bind:checked={understood} />{m.close_understood()}
					</label>
				</div>
			{/if}
			<div class="flex justify-end gap-2">
				<button type="button" onclick={onclose} class="rounded-lg px-4 py-2 font-semibold hover:bg-sunken">{m.cancel()}</button>
				<button
					type="button"
					onclick={onstart}
					disabled={short || (list.length > 0 && !understood)}
					class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent disabled:opacity-50"
				>
					{list.length ? m.close_confirm_burn() : m.close_confirm()}
				</button>
			</div>
		{/if}
	</div>
</Modal>
