<script>
	import '../app.css';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { navigating, page } from '$app/state';
	import ConnectModal from '#lib/connect/ConnectModal.svelte';
	import { startWallets } from '#lib/connect/wallets.svelte.js';
	import Attribution from '#lib/ui/Attribution.svelte';
	import TopBar from '#lib/ui/TopBar.svelte';
	import AddressModal from '#lib/wallet/AddressModal.svelte';
	import { closeModal } from '#lib/url.js';

	// The frame of every page: bar on top, the page in the middle (it scrolls), data credits at the bottom.
	// The two modals live here so any page can open them from the URL (?modal=address, ?modal=connect).
	let { children } = $props();
	const modal = $derived(page.url.searchParams.get('modal'));
	const close = () => goto(closeModal(page.url), { replace: true, reset: false });

	onMount(startWallets);
</script>

<div class="grid h-dvh grid-cols-[minmax(0,1fr)] grid-rows-[auto_minmax(0,1fr)_auto]">
	<TopBar />
	<main class="relative overflow-auto">
		{#if navigating.to}
			<div class="sticky top-0 z-20 h-0.5 w-full overflow-hidden bg-sunken" role="progressbar" aria-busy="true">
				<div class="h-full w-1/3 bg-accent motion-safe:animate-[slide_1.2s_ease-in-out_infinite]"></div>
			</div>
		{/if}
		{@render children()}
	</main>
	<Attribution />
</div>

{#if modal === 'address'}<AddressModal onclose={close} />{/if}
{#if modal === 'connect'}<ConnectModal onclose={close} />{/if}

<style>
	@keyframes -global-slide {
		from {
			translate: -100% 0;
		}
		to {
			translate: 300% 0;
		}
	}
</style>
