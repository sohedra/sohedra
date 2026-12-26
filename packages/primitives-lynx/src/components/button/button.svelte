<!--
  @component
  A button component that can be used to trigger actions. Renders a `<view>` element.
-->
<script lang="ts">
	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { FormContext } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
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

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled, focusableWhenDisabled }));

	// 4. Own wiring
	function ontap(event: PressEvent) {
		if (type === "submit") form.requestSubmit(event);
		if (type === "reset") form.reset();
	}
</script>

<Part bind:ref state={{ disabled }} {ontap} user={rest} after={button.after} />
