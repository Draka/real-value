<script>
	import { m } from '#lib/paraglide/messages.js';

	// How the numbers are made, folded away for those who want to check
</script>

<details class="disclosure -mt-2 text-sm">
	<summary class="font-semibold text-muted hover:text-text">{m.method_title()}</summary>
	<div class="grid max-w-[70ch] gap-2 pt-2 pl-6 text-muted">
		<p>{m.method_list()}</p>
		<p>{m.method_exit()}</p>
		<p>{m.method_close()}</p>
		<p>{m.method_sellable()}</p>
	</div>
</details>
