<script>
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Modal from '#lib/ui/Modal.svelte';
	import { openModal, walletPath } from '#lib/url.js';
	import { connect, connection } from './wallets.svelte.js';

	// Lists the Solana wallets installed in this browser; picking one connects it and opens its page
	let { onclose } = $props();
	/** @type {string | null} */
	let trying = $state(null);

	/** @param {import('@wallet-standard/base').Wallet} wallet */
	async function pick(wallet) {
		trying = wallet.name;
		const address = await connect(wallet);
		trying = null;
		if (address) goto(walletPath(address));
	}
</script>

<Modal title={m.connect_title()} text={m.connect_text()} {onclose}>
	{#if connection.wallets.length}
		<ul class="grid gap-2">
			{#each connection.wallets as wallet (wallet.name)}
				<li>
					<button
						type="button"
						onclick={() => pick(wallet)}
						disabled={trying !== null}
						class="flex w-full items-center gap-3 rounded-xl border border-border px-4 py-3 text-left font-semibold hover:bg-sunken disabled:opacity-60"
					>
						<img src={wallet.icon} alt="" class="size-8 rounded-lg" />
						{trying === wallet.name ? m.connect_connecting({ wallet: wallet.name }) : wallet.name}
					</button>
				</li>
			{/each}
		</ul>
		{#if connection.status === 'error'}<p role="alert" class="mt-3 text-sm text-bad">{m.connect_error()}</p>{/if}
	{:else}
		<p class="font-semibold">{m.connect_none_title()}</p>
		<p class="text-sm text-muted">{m.connect_none_text()}</p>
		<div class="mt-3 flex flex-wrap gap-2 text-sm font-semibold">
			<a href="https://phantom.com" target="_blank" rel="noopener" class="rounded-lg border border-border px-3 py-2">Phantom</a>
			<a href="https://solflare.com" target="_blank" rel="noopener" class="rounded-lg border border-border px-3 py-2">Solflare</a>
			<a href={openModal(page.url, 'address')} data-sveltekit-replacestate class="rounded-lg bg-accent px-3 py-2 text-on-accent">
				{m.connect_paste()}
			</a>
		</div>
	{/if}
</Modal>
