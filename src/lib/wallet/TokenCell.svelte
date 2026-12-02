<script>
	import { Snowflake, TriangleExclamationPoint } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { share, usdCompact } from '#lib/format.js';
	import { isOffensive, shortAddress } from '#lib/tokens.js';
	import { tokenUrl } from '#lib/url.js';

	// Who the token is and why it sells the way it does. A name is the creator's own choice: it is shown for tokens
	// CoinGecko lists and for tokens with a real market, unless it is offensive. Otherwise the row shows the token's
	// address, and the name is one click away.
	/** @type {{ row: import('./rows.js').Row }} */
	let { row } = $props();
	const h = $derived(row.holding);
	const listed = $derived(h.coinId !== null);
	const trusted = $derived((listed || row.category === 'sellable' || row.category === 'loss') && !isOffensive(`${h.symbol} ${h.name}`));
	let reveal = $state(false);
	const named = $derived(trusted || reveal);
	const impact = $derived(row.quote?.priceImpact ?? null);
	const liquidity = $derived(h.reserveUsd ? m.row_liquidity({ amount: usdCompact(h.reserveUsd) }) : null);
	/** Why it sells the way it does, from CoinGecko's liquidity and Jupiter's price impact */
	const why = $derived.by(() => {
		if (row.reason === 'cash') return m.row_cash();
		if (row.reason === 'no_route') return [m.row_no_market(), liquidity].filter(Boolean).join(' · ');
		if (row.category === 'sellable' || row.category === 'loss') {
			return [liquidity, impact !== null ? m.row_impact({ percent: share(impact) }) : null].filter(Boolean).join(' · ');
		}
		return '';
	});
</script>

<div class="flex gap-2.5">
	{#if h.info?.image && named}
		<img src={h.info.image} alt="" loading="lazy" class="mt-0.5 size-6 shrink-0 rounded-full bg-sunken" />
	{:else}
		<span class="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-[0.65rem] font-bold text-muted" aria-hidden="true">
			{named ? h.symbol.slice(0, 1).toUpperCase() : '?'}
		</span>
	{/if}
	<div class="grid min-w-0 gap-0.5">
		{#if named}
			<a href={tokenUrl(h)} target="_blank" rel="noopener" class="truncate font-semibold hover:underline">{h.symbol}</a>
			<span class="max-w-52 truncate text-xs text-muted">{listed ? h.name : `${h.name} · ${m.row_unverified()}`}</span>
		{:else}
			<a href={tokenUrl(h)} target="_blank" rel="noopener" class="font-mono text-sm font-semibold hover:underline">{shortAddress(h.mint)}</a>
			<span class="text-xs text-muted">
				{m.row_unverified()} ·
				<button type="button" onclick={() => (reveal = true)} class="underline hover:text-text">{m.row_show_name()}</button>
			</span>
		{/if}

		{#if h.imitates}
			<span class="flex items-center gap-1 text-xs font-semibold text-bad"><TriangleExclamationPoint size={12} />{m.row_imitates({ symbol: h.imitates })}</span>
		{/if}
		{#if row.reason === 'honeypot'}
			<span class="flex items-center gap-1 text-xs font-semibold text-bad"><TriangleExclamationPoint size={12} />{m.row_honeypot()}</span>
		{/if}
		{#if h.info?.freezeAuthority && h.plan !== 'cash'}
			<span class="flex items-center gap-1 text-xs text-warn"><Snowflake size={12} />{m.row_freeze()}</span>
		{/if}

		{#if why}<span class="text-xs text-muted">{why}</span>{/if}
	</div>
</div>
