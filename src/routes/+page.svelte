<script>
	import { Wallet } from '@lucide/svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { usd } from '#lib/format.js';
	import { DEMO_WALLET, openModal, walletPath } from '#lib/url.js';

	// Home: the idea in one example, how it works, and the way in: your own wallet (connect it or paste its
	// address). The example wallet is there for a look without one.
	const steps = [m.home_step_list, m.home_step_exit, m.home_step_sort];
</script>

<svelte:head><title>{m.app_name()} — {m.home_title()}</title></svelte:head>

<section class="mx-auto grid max-w-2xl gap-8 px-6 py-14">
	<h1 class="text-4xl font-bold tracking-tight sm:text-5xl">{m.home_title()}</h1>

	<figure class="grid gap-1 rounded-2xl bg-surface p-6 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.18)]">
		<p class="text-lg text-muted">
			{m.home_example_says()}
			<s class="font-mono font-semibold decoration-2">{usd(48200)}</s>
		</p>
		<p class="text-2xl font-semibold sm:text-3xl">
			{m.home_example_get()} <span class="font-mono text-good">{usd(9100)}</span>
		</p>
		<figcaption class="mt-2 text-xs text-muted">{m.home_example_note()}</figcaption>
	</figure>

	<p class="text-lg text-muted">{m.home_lead()}</p>

	<ol class="grid gap-3">
		{#each steps as step, i (i)}
			<li class="flex gap-3">
				<span class="grid size-6 shrink-0 place-items-center rounded-full bg-sunken font-mono text-xs font-bold">{i + 1}</span>
				{step()}
			</li>
		{/each}
	</ol>

	<div class="grid justify-items-start gap-4">
		<div class="flex flex-wrap gap-3">
			<a href={openModal(page.url, 'connect')} class="flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 font-semibold text-on-accent">
				<Wallet size={18} />{m.connect_button()}
			</a>
			<a href={openModal(page.url, 'address')} class="rounded-lg border border-border bg-surface px-5 py-2.5 font-semibold hover:bg-sunken">
				{m.home_paste()}
			</a>
		</div>
		<a href={walletPath(DEMO_WALLET)} class="text-sm font-semibold text-muted underline hover:text-text">{m.home_demo()}</a>
	</div>
</section>
