<!--
  @component
  Groups the input with the increment and decrement buttons. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldGroupProps } from "./number-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NumberFieldGroupProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.Group");
</script>

<Part
	tag="div"
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	role="group"
	user={rest}
/>
