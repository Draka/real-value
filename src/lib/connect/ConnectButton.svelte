<script>
	import { LogOut, Wallet } from '@lucide/svelte';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import IconButton from '#lib/ui/IconButton.svelte';
	import { shortAddress } from '#lib/tokens.js';
	import { openModal, walletPath } from '#lib/url.js';
	import { connection, disconnect } from './wallets.svelte.js';

	// Connected: the short address (goes to its page) and a disconnect button. Otherwise: "Connect wallet".
</script>

{#if connection.address}
	<a
		href={walletPath(connection.address)}
		class="flex items-center gap-2 rounded-lg bg-sunken px-3 py-1.5 font-mono text-sm"
		title={m.your_wallet()}
	>
		{#if connection.wallet?.icon}<img src={connection.wallet.icon} alt="" class="size-4" />{/if}
		{shortAddress(connection.address)}
	</a>
	<IconButton label={m.disconnect()} onclick={disconnect}><LogOut size={18} /></IconButton>
{:else}
	<a
		href={openModal(page.url, 'connect')}
		class="flex items-center gap-2 rounded-lg bg-accent px-3 py-1.5 text-sm font-semibold text-on-accent"
	>
		<Wallet size={16} />
		<span class="hidden sm:inline">{m.connect_button()}</span>
	</a>
{/if}
