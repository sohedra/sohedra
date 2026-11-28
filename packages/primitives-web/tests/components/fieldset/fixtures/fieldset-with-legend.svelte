<!-- A Fieldset.Root with an optional Fieldset.Legend and a native input. -->
<script lang="ts">
	import { Fieldset } from "#lib/components/fieldset/index.js";

	let {
		disabled = false,
		legendId,
		showLegend = true,
	}: { disabled?: boolean; legendId?: string; showLegend?: boolean } = $props();
</script>

<Fieldset.Root {disabled} data-testid="fieldset">
	{#if showLegend}
		<Fieldset.Legend id={legendId} data-testid="legend">Legend</Fieldset.Legend>
	{/if}
	<input />
</Fieldset.Root>
