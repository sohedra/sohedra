<!--
  @component
  A paragraph with additional information about the field. Renders a `<view>` element.
-->
<script lang="ts">
	import { fieldItemPartState } from "@sohedra/primitives-core/field";

	import { FieldItemContext, FieldRootContext } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldDescriptionProps } from "./field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: FieldDescriptionProps = $props();

	// 2. Store and context
	const field = FieldRootContext.get("Field.Description");
	const item = FieldItemContext.current();
</script>

<Part
	bind:ref
	state={fieldItemPartState(field.state, item)}
	attrs={fieldStateMapping}
	user={rest}
/>
