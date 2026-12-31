<!--
  @component
  A button component that can be used to trigger actions. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { isOuterDisabled, useButton, type PressEvent } from "../../foundation/button/index.js";
	import { FormContext, useFieldsetButton } from "../../foundation/form/index.js";
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import type { ButtonProps } from "./button-types.js";

	// 1. Props
	let {
		type = "button",
		disabled = false,
		focusableWhenDisabled = false,
		ref = $bindable(null),
		...rest
	}: ButtonProps = $props();

	// 2. Store and context
	const form = FormContext.current();
	const fieldset = useFieldsetButton();
	const isDisabled = $derived(disabled || fieldset.disabled || isOuterDisabled(rest));

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: isDisabled, focusableWhenDisabled }));
	// The confirm key in a field submits only a form that its first submit button would.
	const attachment = attachmentProps((element: LynxElement) =>
		type === "submit" ? form.registerSubmitButton(element, () => isDisabled) : undefined,
	);

	// 4. Own wiring
	function ontap(event: PressEvent) {
		if (type === "submit") {
			form.requestSubmit(event);
		}
		if (type === "reset") {
			form.reset();
		}
	}
</script>

<Part
	bind:ref
	state={{ disabled: isDisabled }}
	{ontap}
	{...attachment}
	user={rest}
	after={button.after}
/>
