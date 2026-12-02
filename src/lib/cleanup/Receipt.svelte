<script>
	import { CircleCheck } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { sol, usd } from '#lib/format.js';
	import { txUrl } from '#lib/url.js';

	// What this visit already did, with every transaction one click from Solscan
	/** @type {{ receipt: { count: number, sol: number, usd: number, closed: number, signatures: string[] } }} */
	let { receipt } = $props();
</script>

{#if receipt.count || receipt.closed}
	<section aria-labelledby="receipt" class="grid gap-2 rounded-2xl bg-surface p-4 sm:p-5">
		<h2 id="receipt" class="flex items-center gap-2 text-lg font-semibold"><CircleCheck size={20} class="text-good" />{m.receipt_title()}</h2>
		<ul class="grid gap-1">
			{#if receipt.count}<li>{m.receipt_sold({ count: receipt.count, amount: usd(receipt.usd) })}</li>{/if}
			{#if receipt.closed}<li>{m.receipt_closed({ count: receipt.closed, sol: sol(receipt.sol) })}</li>{/if}
		</ul>
		<p class="flex flex-wrap gap-x-3 gap-y-1 text-sm text-muted">
			{m.receipt_transactions()}
			{#each receipt.signatures as signature, i (signature)}
				<a href={txUrl(signature)} target="_blank" rel="noopener" class="font-semibold text-accent underline">#{i + 1}</a>
			{/each}
		</p>
	</section>
{/if}
