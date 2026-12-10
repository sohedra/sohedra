<!--
  A Field with a non-native Field.Label (a `<div>`) and a Checkbox that "Toggle" swaps for a Select
  and back: two kinds of control taking turns under one label, which the demo doesn't have.
-->
<script lang="ts">
	import { Checkbox } from "#lib/components/checkbox/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { Select } from "#lib/components/select/index.js";

	let showSelect = $state(false);
</script>

<Field.Root>
	<Field.Label nativeLabel={false} data-testid="label">
		{#snippet render({ props })}
			<div {...props}>Label</div>
		{/snippet}
	</Field.Label>
	{#if showSelect}
		<Select.Root>
			<Select.Trigger data-testid="trigger">
				<Select.Value placeholder="Pick one" />
			</Select.Trigger>
		</Select.Root>
	{:else}
		<Checkbox.Root data-testid="checkbox" />
	{/if}
</Field.Root>
<button type="button" onclick={() => (showSelect = !showSelect)}>Toggle</button>
