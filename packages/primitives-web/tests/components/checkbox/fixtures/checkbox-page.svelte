<!--
  Checkboxes as a page renders them, each with an indicator: labelled by a wrapping label ("Accept
  the terms"), by a Field.Label wrapping it in an invalid field ("Subscribe"), by a sibling
  Field.Label ("Remember me"), and rendered as a native button ("Send a copy").
-->
<script lang="ts">
	import { Checkbox } from "#lib/components/checkbox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		checked = false,
		indeterminate = false,
		disabled = false,
		readOnly = false,
		required = false,
	}: {
		checked?: boolean;
		indeterminate?: boolean;
		disabled?: boolean;
		readOnly?: boolean;
		required?: boolean;
	} = $props();
</script>

<label>
	<Checkbox.Root defaultChecked={checked} {indeterminate} {disabled} {readOnly} {required}>
		<Checkbox.Indicator />
	</Checkbox.Root>
	Accept the terms
</label>

<Field.Root invalid>
	<Field.Label>
		<Checkbox.Root defaultChecked={checked} {disabled}>
			<Checkbox.Indicator keepMounted />
		</Checkbox.Root>
		Subscribe
	</Field.Label>
	<Field.Description>Weekly, no spam.</Field.Description>
	<Field.Error match>Pick this to continue.</Field.Error>
</Field.Root>

<Field.Root>
	<Checkbox.Root defaultChecked={checked} {disabled}><Checkbox.Indicator /></Checkbox.Root>
	<Field.Label>Remember me</Field.Label>
</Field.Root>

<Field.Root>
	<Field.Label>Send a copy</Field.Label>
	<Checkbox.Root defaultChecked={checked} {disabled} nativeButton>
		<Checkbox.Indicator />
		{#snippet render({ props, children })}
			<button {...props as Record<string, unknown>}>{@render children?.()}</button>
		{/snippet}
	</Checkbox.Root>
</Field.Root>
