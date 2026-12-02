<script>
	import { untrack } from 'svelte';
	import HoldingGroup from './HoldingGroup.svelte';
	import Method from './Method.svelte';
	import { createQuotes } from './quotes.js';
	import { buildRows, groupRows, totals } from './rows.js';
	import Summary from './Summary.svelte';

	// The report for one wallet: CoinGecko's data comes in `report`; Jupiter quotes fill in one by one
	/** @type {{ report: { holdings: import('#lib/types.js').Holding[], solPrice: number, rentUsd: number } }} */
	let { report } = $props();

	/** @type {Record<string, import('#lib/types.js').Quote | null>} */
	let quotes = $state({});
	/** @type {ReturnType<typeof createQuotes> | undefined} */
	let runner;
	$effect(() =>
		untrack(() => {
			runner = createQuotes(report.holdings, (mint, quote) => {
				if (quote === undefined) delete quotes[mint];
				else quotes[mint] = quote;
			});
			return runner.stop;
		})
	);

	const rows = $derived(buildRows(report.holdings, quotes, report.rentUsd));
	const groups = $derived(groupRows(rows));
	const t = $derived(totals(rows, report.solPrice));
	const retry = () => runner?.retry(rows.filter((r) => r.category === 'failed').map((r) => r.holding));
</script>

<Summary {t} onretry={retry} />
<Method />
{#each groups as group (group.category)}
	<HoldingGroup {group} solPrice={report.solPrice} onretry={retry} />
{/each}
