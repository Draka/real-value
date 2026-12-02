<script>
	import { CircleExclamationPoint } from '@lucide/svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Empty from '#lib/ui/Empty.svelte';
	import { openModal } from '#lib/url.js';

	// Errors in plain words, with a way forward: check a wallet, or go home
	const notFound = $derived(page.status === 404);
</script>

<Empty
	icon={CircleExclamationPoint}
	title={notFound ? m.error_not_found_title() : m.error_other_title()}
	text={notFound ? m.error_not_found_text() : ''}
>
	<a href={openModal(page.url, 'address')} class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.home_check()}</a>
	<a href="/" class="rounded-lg border border-border bg-surface px-4 py-2 font-semibold">{m.error_home()}</a>
</Empty>
