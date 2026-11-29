<!--
  @component
  A button component that can be used to trigger actions. Renders a `<button>` element.
-->
<script lang="ts">
	import { useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { ButtonProps } from "./button-types.js";

	// 1. Props
	let {
		disabled = false,
		focusableWhenDisabled = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: ButtonProps = $props();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled, focusableWhenDisabled, native: nativeButton }));
</script>

<Part tag="button" bind:ref state={{ disabled }} user={rest} after={button.after} />
