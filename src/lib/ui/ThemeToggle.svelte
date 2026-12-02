<script>
	import { Moon, Sun } from '@lucide/svelte';
	import { onMount } from 'svelte';
	import { m } from '#lib/paraglide/messages.js';
	import { readTheme, theme, toggleTheme } from '#lib/theme.svelte.js';
	import IconButton from './IconButton.svelte';

	// Switches between light and dark
	onMount(readTheme);
</script>

<IconButton label={m.theme_toggle()} onclick={toggleTheme}>
	{#if theme.dark}<Sun size={18} />{:else}<Moon size={18} />{/if}
</IconButton>
