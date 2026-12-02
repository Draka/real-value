<script>
	import { m } from '#lib/paraglide/messages.js';
	import { usd } from '#lib/format.js';

	// The listed value as one bar: the part selling recovers, the part closing accounts recovers, and the rest,
	// which only exists on paper. The bar is as wide as whichever is bigger, the listed value or the recovery.
	let { listUsd, sellUsd, reclaimUsd } = $props();
	const whole = $derived(Math.max(listUsd, sellUsd + reclaimUsd, 0.000001));
	const lost = $derived(Math.max(0, listUsd - sellUsd));
	const pct = (/** @type {number} */ v) => `${(v / whole) * 100}%`;
</script>

<div class="grid gap-2">
	<div
		role="img"
		aria-label="{m.bar_label()}: {m.bar_sell()} {usd(sellUsd)}, {m.bar_close()} {usd(reclaimUsd)}, {m.bar_lost()} {usd(lost)}"
		class="flex h-3 overflow-hidden rounded-full bg-sunken"
	>
		<div class="h-full bg-good motion-safe:transition-[width] motion-safe:duration-500" style:width={pct(sellUsd)}></div>
		<div class="h-full bg-reclaim motion-safe:transition-[width] motion-safe:duration-500" style:width={pct(reclaimUsd)}></div>
	</div>
	{#if lost >= 0.005}
		<p class="flex items-center gap-2 text-xs text-muted">
			<span class="size-2 rounded-full bg-sunken ring-1 ring-border"></span>{m.bar_lost()}
			<span class="font-mono">{usd(lost)}</span>
		</p>
	{/if}
</div>
