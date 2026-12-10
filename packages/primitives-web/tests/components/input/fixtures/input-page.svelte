<!--
  Inputs as a page renders them: one in a Field with its label ("City"), and one on its own, named
  by `aria-label` ("Search"). Both get `disabled`; `invalid` makes the field invalid and shows its
  error.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Input } from "#lib/components/input/index.js";

	let { disabled, invalid }: { disabled?: boolean; invalid?: boolean } = $props();
</script>

<Field.Root name="city" {invalid}>
	<Field.Label>City</Field.Label>
	<Input defaultValue="Ankara" {disabled} />
	{#if invalid}
		<Field.Error match>Required.</Field.Error>
	{/if}
</Field.Root>
<Input aria-label="Search" {disabled} />
