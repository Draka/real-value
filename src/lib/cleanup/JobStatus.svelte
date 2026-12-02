<script>
	import { LoaderCircle } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';

	// Where a running cleanup is, in words, announced to screen readers as it moves
	/** @type {{ step: import('./job.js').Job['step'] }} */
	let { step } = $props();
	const text = $derived.by(() => {
		if (!step) return m.step_starting();
		const { phase, done, total } = step;
		if (phase === 'orders') return m.step_orders({ done, total });
		if (phase === 'prepare') return m.step_prepare();
		if (phase === 'sign') return total === 1 ? m.step_sign_one() : m.step_sign({ count: total });
		if (phase === 'send') return m.step_send({ done, total });
		return m.step_confirm({ done, total });
	});
</script>

<p role="status" class="flex items-center gap-2 rounded-lg bg-sunken px-3 py-2.5 text-sm font-semibold">
	<LoaderCircle size={16} class="shrink-0 motion-safe:animate-spin" />{text}
</p>
