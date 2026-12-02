<script>
	import { ClipboardPaste } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import { m } from '#lib/paraglide/messages.js';
	import Modal from '#lib/ui/Modal.svelte';
	import { findAddress } from '#lib/tokens.js';
	import { walletPath } from '#lib/url.js';

	// Asks for a wallet address (or an explorer link holding one) and opens its page
	let { onclose } = $props();
	let text = $state('');
	let tried = $state(false);
	let canPaste = $state(false);
	const address = $derived(findAddress(text));
	const invalid = $derived(tried && !address);

	onMount(() => (canPaste = typeof navigator.clipboard?.readText === 'function'));

	async function paste() {
		text = (await navigator.clipboard.readText().catch(() => '')) || text;
		if (findAddress(text)) goto(walletPath(/** @type {string} */ (findAddress(text))));
	}

	/** @param {SubmitEvent} e */
	function submit(e) {
		e.preventDefault();
		tried = true;
		if (address) goto(walletPath(address));
	}
</script>

<Modal title={m.address_title()} text={m.address_text()} {onclose}>
	<form onsubmit={submit} class="grid gap-3">
		<label for="address" class="text-sm font-medium">{m.address_label()}</label>
		<div class="flex gap-2">
			<!-- svelte-ignore a11y_autofocus -->
			<input
				id="address"
				bind:value={text}
				autofocus
				autocomplete="off"
				autocapitalize="off"
				spellcheck="false"
				placeholder={m.address_placeholder()}
				aria-invalid={invalid}
				aria-describedby={invalid ? 'address-error' : undefined}
				class="min-w-0 flex-1 rounded-lg border border-border bg-background px-3 py-2 font-mono text-base sm:text-sm aria-invalid:border-bad"
			/>
			{#if canPaste}
				<button type="button" onclick={paste} class="flex items-center gap-1.5 rounded-lg border border-border px-3 text-sm font-semibold hover:bg-sunken">
					<ClipboardPaste size={16} />{m.address_paste()}
				</button>
			{/if}
		</div>
		{#if invalid}<p id="address-error" class="text-sm text-bad">{m.address_invalid()}</p>{/if}
		<button type="submit" class="rounded-lg bg-accent px-4 py-2 font-semibold text-on-accent">{m.address_submit()}</button>
	</form>
</Modal>
