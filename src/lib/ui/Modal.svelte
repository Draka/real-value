<script>
	import { X } from '@lucide/svelte';
	import { m } from '#lib/paraglide/messages.js';
	import IconButton from './IconButton.svelte';

	// A real modal (<dialog>): traps focus, Esc and a click outside close it. On phones it slides up from the bottom.
	// The caller decides when it exists (from the URL: ?modal=…) and what closing does.
	// Removing it from the page fires `close` in Chrome: that one is ignored, or it would undo the navigation.
	let { title, text = '', onclose, children } = $props();
	/** @type {HTMLDialogElement} */
	let dialog;
	let alive = true;
	$effect(() => {
		dialog.showModal();
		return () => (alive = false);
	});
</script>

<dialog
	bind:this={dialog}
	onclose={() => alive && onclose()}
	onclick={(e) => e.target === dialog && dialog.close()}
	class="mx-auto mt-auto mb-0 w-full max-w-none rounded-t-2xl border border-border bg-surface p-0 text-text shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-[2px] sm:m-auto sm:w-[min(32rem,calc(100vw-2rem))] sm:rounded-2xl"
>
	<header class="flex items-start gap-4 px-5 pt-4 pb-2">
		<div class="flex-1">
			<h2 class="text-lg font-semibold">{title}</h2>
			{#if text}<p class="text-sm text-muted">{text}</p>{/if}
		</div>
		<IconButton label={m.close()} onclick={() => dialog.close()}><X size={18} /></IconButton>
	</header>
	<div class="px-5 pt-2 pb-5">{@render children()}</div>
</dialog>
