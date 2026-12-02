<script>
	import { Check, Copy, ExternalLink, Search } from '@lucide/svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import { connection } from '#lib/connect/wallets.svelte.js';
	import { copyText } from '#lib/copy.js';
	import IconButton from '#lib/ui/IconButton.svelte';
	import { shortAddress } from '#lib/tokens.js';
	import { openModal, solscanUrl } from '#lib/url.js';

	// Which wallet this is: short address as the title, copy, open in Solscan, and a way to check another one
	let { address } = $props();
	let copied = $state(false);

	async function copy() {
		copied = await copyText(address);
		setTimeout(() => (copied = false), 1500);
	}
</script>

<header class="flex flex-wrap items-center gap-x-2 gap-y-3">
	<h1 class="font-mono text-2xl font-bold">{m.wallet_title({ address: shortAddress(address) })}</h1>
	{#if connection.address === address}
		<span class="rounded-full bg-sunken px-2 py-0.5 text-xs font-semibold">{m.your_wallet()}</span>
	{/if}
	<IconButton label={copied ? m.wallet_copied() : m.wallet_copy()} onclick={copy}>
		{#if copied}<Check size={18} />{:else}<Copy size={18} />{/if}
	</IconButton>
	<a href={solscanUrl(address)} target="_blank" rel="noopener" title={m.wallet_explorer()} aria-label={m.wallet_explorer()} class="grid size-9 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-text">
		<ExternalLink size={18} />
	</a>
	<a href={openModal(page.url, 'address')} class="ml-auto flex items-center gap-2 rounded-lg border border-border bg-surface px-3 py-2 text-sm font-semibold hover:bg-sunken">
		<Search size={16} />{m.wallet_other()}
	</a>
</header>
