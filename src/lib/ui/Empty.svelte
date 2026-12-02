<script>
	// Shown where there is nothing yet: an icon, two lines of text and, optionally, what to do next
	let { icon: Icon, title, text = '', children = undefined } = $props();
</script>

<div class="grid place-items-center gap-2 py-16 text-center">
	<Icon size={32} class="text-muted" />
	<p class="font-semibold">{title}</p>
	{#if text}<p class="max-w-sm text-sm text-muted">{text}</p>{/if}
	{#if children}<div class="mt-3 flex flex-wrap justify-center gap-2">{@render children()}</div>{/if}
</div>
