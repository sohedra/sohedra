<!--
  @component
  A stepper button that decreases the field value when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import { useNumberFieldStepper } from "./number-field-stepper.js";
	import type { NumberFieldDecrementProps } from "./number-field-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: NumberFieldDecrementProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.Decrement");

	// 3. Shared behaviours
	const stepper = useNumberFieldStepper(numberField, () => ({ disabled }), { isIncrement: false });
</script>

<Part bind:ref state={stepper.state} {...stepper.props} user={rest} after={stepper.after} />
