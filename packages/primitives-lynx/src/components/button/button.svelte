<!--
  @component
  A button component that can be used to trigger actions. Renders a `<view>` element.
-->
<script lang="ts">
	import { useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { ButtonProps } from "./button-types.js";

	// 1. Props
	let {
		disabled = false,
		focusableWhenDisabled = false,
		ref = $bindable(null),
		...rest
	}: ButtonProps = $props();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled, focusableWhenDisabled }));
</script>

<Part bind:ref state={{ disabled }} user={rest} after={button.after} />
