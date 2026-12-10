<!--
  A Field.Root labelled "Answer" whose control is a CheckboxGroup (`multi`) or a Field.Control: one
  control replaces the other in the same field.
-->
<script lang="ts">
	import CheckboxGroup from "#lib/components/checkbox-group/checkbox-group.svelte";
	import CheckboxRoot from "#lib/components/checkbox/checkbox-root.svelte";
	import { Field } from "#lib/components/field/index.js";

	let { multi }: { multi: boolean } = $props();
</script>

<Field.Root>
	<Field.Label>Answer</Field.Label>
	{#if multi}
		<CheckboxGroup allValues={["a"]}>
			<CheckboxRoot value="a" />
		</CheckboxGroup>
	{:else}
		<Field.Control data-testid="control" />
	{/if}
</Field.Root>
