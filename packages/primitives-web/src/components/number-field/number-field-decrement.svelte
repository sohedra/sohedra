<!--
  @component
  A stepper button that decreases the field value when clicked. Renders a `<button>` element.
-->
<script lang="ts">
	import { NumberFieldStepperStore } from "@sohedra/primitives-core/number-field";

	import { Part, webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { pressAndHoldListeners } from "../../foundation/press/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import { stepperInput, useNumberFieldStepper } from "./number-field-stepper.js";
	import type { NumberFieldDecrementProps } from "./number-field-types.js";

	// 1. Props
	let {
		disabled,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: NumberFieldDecrementProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.Decrement");
	const stepper = new NumberFieldStepperStore<WebTypes>(
		() => ({ disabled: disabled ?? undefined }),
		{
			root: numberField,
			// A hold's release anywhere in the input's window ends it.
			listeners: pressAndHoldListeners(() => numberField.input as Element | null, stepperInput),
			isIncrement: false,
			platform: webPlatform,
		},
	);

	// 3. Shared behaviours
	const wiring = useNumberFieldStepper(stepper, () => ({ nativeButton }));
</script>

<Part
	tag="button"
	bind:ref
	state={stepper.state}
	attrs={numberFieldStateMapping}
	{...wiring.props}
	user={rest}
	after={wiring.after}
/>
