<script>
	import { LoaderCircle } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';

	// Placeholder while CoinGecko reads the wallet: the shape of the summary and a few rows
</script>

<div class="grid gap-4" aria-busy="true">
	<p role="status" class="flex items-center gap-2 text-sm text-muted">
		<LoaderCircle size={16} class="motion-safe:animate-spin" />{m.wallet_loading()}
	</p>
	<div class="grid gap-3 rounded-2xl bg-surface p-6">
		<div class="h-5 w-48 rounded bg-sunken"></div>
		<div class="h-10 w-80 max-w-full rounded bg-sunken"></div>
		<div class="h-3 w-full rounded-full bg-sunken"></div>
	</div>
	{#each [1, 2, 3, 4] as i (i)}<div class="h-12 rounded-xl bg-surface"></div>{/each}
</div>
