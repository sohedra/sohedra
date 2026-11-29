<!--
  A NumberField as a page has it: a Field with its label in the scrub area, the steppers around the
  input, and an error shown while the field is invalid.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { NumberField } from "#lib/components/number-field/index.js";

	let {
		label = "Quantity",
		name,
		value = 5,
		empty = false,
		min = 0,
		max = 10,
		format,
		locale,
		disabled = false,
		readOnly = false,
		invalid = false,
	}: {
		label?: string;
		name?: string;
		value?: number;
		/** Starts with no value. */
		empty?: boolean;
		min?: number;
		max?: number;
		format?: Intl.NumberFormatOptions;
		locale?: string;
		disabled?: boolean;
		readOnly?: boolean;
		invalid?: boolean;
	} = $props();
</script>

<Field.Root {name} {invalid}>
	<NumberField.Root
		defaultValue={empty ? undefined : value}
		{min}
		{max}
		{format}
		{locale}
		{disabled}
		{readOnly}
	>
		<NumberField.ScrubArea>
			<Field.Label data-testid="label">{label}</Field.Label>
			<NumberField.ScrubAreaCursor />
		</NumberField.ScrubArea>
		<NumberField.Group>
			<NumberField.Decrement />
			<NumberField.Input />
			<NumberField.Increment />
		</NumberField.Group>
	</NumberField.Root>
	<Field.Error match>Out of stock.</Field.Error>
</Field.Root>
