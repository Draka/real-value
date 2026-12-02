<script>
	import { Wallet } from '@lucide/svelte';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { m } from '#lib/paraglide/messages.js';
	import Empty from '#lib/ui/Empty.svelte';
	import { shortAddress } from '#lib/tokens.js';
	import { openModal } from '#lib/url.js';
	import WalletHeader from '#lib/wallet/WalletHeader.svelte';
	import WalletReport from '#lib/wallet/WalletReport.svelte';
	import WalletSkeleton from '#lib/wallet/WalletSkeleton.svelte';

	// A wallet: the header at once, a skeleton while CoinGecko answers, then the report
	let { data } = $props();
</script>

<svelte:head><title>{m.app_name()} · {shortAddress(data.wallet)}</title></svelte:head>

<div class="mx-auto grid max-w-5xl gap-6 px-4 py-6">
	<WalletHeader address={data.wallet} />
	{#await data.report}
		<WalletSkeleton />
	{:then report}
		{#if !report}
			<Empty icon={Wallet} title={m.error_wallet_title()} text={m.error_wallet_text()}>
				<button type="button" onclick={() => invalidateAll()} class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.error_retry()}</button>
			</Empty>
		{:else if report.holdings.length === 0}
			<Empty icon={Wallet} title={m.empty_title()} text={m.empty_text()}>
				<a href={openModal(page.url, 'address')} class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.wallet_other()}</a>
			</Empty>
		{:else}
			{#key data.wallet}<WalletReport wallet={data.wallet} {report} />{/key}
		{/if}
	{/await}
</div>
