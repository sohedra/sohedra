<!--
  Calls `Combobox.useFilter(options)` (without arguments when `options` is undefined) and renders
  each check's result as text in a span named by its key.
-->
<script lang="ts">
	import type { TextFilter } from "@sohedra/primitives-core/foundation/filter";

	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		options,
		checks,
	}: {
		options?: Parameters<typeof Combobox.useFilter>[0];
		checks: Record<string, (filter: TextFilter) => boolean>;
	} = $props();

	const filter = $derived(
		options === undefined ? Combobox.useFilter() : Combobox.useFilter(options),
	);
</script>

<div>
	{#each Object.entries(checks) as [testId, check] (testId)}
		<span data-testid={testId}>{String(check(filter))}</span>
	{/each}
</div>
