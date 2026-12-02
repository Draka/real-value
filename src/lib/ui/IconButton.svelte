<script>
	// A button the size of its icon; the label shows on hover and is read by screen readers
	let { label, onclick, children } = $props();
</script>

<button
	type="button"
	title={label}
	aria-label={label}
	{onclick}
	class="grid size-9 place-items-center rounded-lg text-muted hover:bg-sunken hover:text-text"
>
	{@render children()}
</button>
