<script>
	import { m } from '#lib/paraglide/messages.js';
	import { sol, usd } from '#lib/format.js';

	// Token accounts with nothing left in them: they still hold a deposit, and closing them burns nothing.
	// Read on-chain, so they show up even though CoinGecko lists no balance for them.
	/** @type {{ count: number, sol: number, solPrice: number, owner: boolean, checked: boolean }} */
	let { count, sol: amountSol, solPrice, owner, checked = $bindable() } = $props();
</script>

<section aria-labelledby="group-empty" class="grid gap-3 rounded-2xl bg-surface p-4 sm:p-5">
	<header class="flex flex-wrap items-baseline gap-x-3 gap-y-1">
		<span class="size-2.5 shrink-0 self-center rounded-full bg-reclaim"></span>
		<h2 id="group-empty" class="text-lg font-semibold">{m.group_empty()}</h2>
		<span class="text-sm text-muted">{count === 1 ? m.empty_count_one() : m.empty_count({ count })}</span>
		<span class="ml-auto font-mono font-semibold text-reclaim">+{sol(amountSol)} SOL · {usd(amountSol * solPrice)}</span>
		<p class="w-full text-sm text-muted">{m.group_empty_text()}</p>
	</header>
	{#if owner}
		<label class="flex items-center gap-2 text-sm font-semibold">
			<input type="checkbox" class="size-4" bind:checked />
			{m.pick_empty()}
		</label>
	{/if}
</section>
