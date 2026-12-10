<!--
  The canonical Fieldset: a Fieldset.Root with a legend "Legend" and a field inside, each part
  given its own props object. `legend: false` leaves the legend out.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import {
		Fieldset,
		type FieldsetLegendProps,
		type FieldsetRootProps,
	} from "#lib/components/fieldset/index.js";

	let {
		root = {},
		legend = {},
	}: { root?: FieldsetRootProps; legend?: FieldsetLegendProps | false } = $props();
</script>

<Fieldset.Root {...root}>
	{#if legend}
		<Fieldset.Legend {...legend}>Legend</Fieldset.Legend>
	{/if}
	<Field.Root name="inside">
		<Field.Label>Inside</Field.Label>
		<Field.Control />
	</Field.Root>
</Fieldset.Root>
