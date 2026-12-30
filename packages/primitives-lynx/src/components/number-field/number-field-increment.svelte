<!--
  @component
  A stepper button that increases the field value when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import { useNumberFieldStepper } from "./number-field-stepper.js";
	import type { NumberFieldIncrementProps } from "./number-field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: NumberFieldIncrementProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.Increment");

	// 3. Shared behaviours
	const stepper = useNumberFieldStepper(numberField, () => ({ disabled }), { isIncrement: true });
</script>

<Part
	bind:ref
	state={stepper.state}
	attrs={numberFieldStateMapping}
	{...stepper.props}
	user={rest}
	after={stepper.after}
/>
