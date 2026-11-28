<!-- A field as a page renders it, for the axe checks: label, control, description, an error
  shown while invalid, and a validity report. -->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";

	let {
		invalid = false,
		disabled = false,
		required = false,
	}: { invalid?: boolean; disabled?: boolean; required?: boolean } = $props();
</script>

<Field.Root {invalid} {disabled}>
	<Field.Label>Email</Field.Label>
	<Field.Control type="email" {required} />
	<Field.Description>We never share it.</Field.Description>
	<Field.Error match>Enter a valid email.</Field.Error>
	<Field.Validity>
		{#snippet children({ state })}
			<output>{state.validity.valid ? "Valid" : "Invalid"}</output>
		{/snippet}
	</Field.Validity>
</Field.Root>

<Field.Root>
	<Field.Item>
		<Field.Label>Nickname</Field.Label>
		<Field.Control />
	</Field.Item>
</Field.Root>
