<script>
	import { m } from '#lib/paraglide/messages.js';
	import { getLocale, locales, setLocale } from '#lib/paraglide/runtime.js';

	// English / Spanish. The choice is saved in a cookie and the page reloads in the new language.
	const current = getLocale();
</script>

<div role="group" aria-label={m.language()} class="flex rounded-lg bg-sunken p-0.5 text-xs font-semibold">
	{#each locales as locale (locale)}
		<button
			type="button"
			aria-pressed={locale === current}
			onclick={() => setLocale(locale)}
			class="rounded-md px-2 py-1 uppercase {locale === current ? 'bg-surface text-text shadow-sm' : 'text-muted hover:text-text'}"
		>
			{locale}
		</button>
	{/each}
</div>
