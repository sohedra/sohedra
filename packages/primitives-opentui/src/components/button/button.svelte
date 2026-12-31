<!--
  @component
  A button component that can be used to trigger actions. Renders a `<box>` element.
-->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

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
	// Enter in a field submits only a form that its first submit button would.
	const attachment = attachmentProps((element: OpenTUIElement) =>
		type === "submit" ? form.registerSubmitButton(element, () => isDisabled) : undefined,
	);

	// 4. Own wiring
	function onPress(event: PressEvent) {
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
	{onPress}
	{...attachment}
	user={rest}
	after={button.after}
/>
