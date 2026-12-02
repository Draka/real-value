<script>
	import { m } from '#lib/paraglide/messages.js';
	import ConnectButton from '#lib/connect/ConnectButton.svelte';
	import LanguageSwitch from './LanguageSwitch.svelte';
	import ThemeToggle from './ThemeToggle.svelte';

	// The bar on top of every page: name, wallet connection, language and theme
</script>

<header class="flex items-center gap-2 border-b border-border bg-surface px-4 py-2">
	<a href="/" class="mr-auto flex items-center gap-2 font-semibold">
		<img src="/icon.svg" alt="" class="size-7" />
		{m.app_name()}
	</a>
	<ConnectButton />
	<LanguageSwitch />
	<ThemeToggle />
</header>
