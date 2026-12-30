<!--
  @component
  A label for the field's control, which a press on it presses. Renders a `<box>` element.
-->
<script lang="ts">
	import { fieldItemPartState } from "@sohedra/primitives-core/field";

	import { labelPress } from "../../foundation/button/index.js";
	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { FieldLabelProps } from "./field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: FieldLabelProps = $props();

	// 2. Store and context
	const field = FieldRootContext.get("Field.Label");
	const item = FieldItemContext.current();
	const labelable = LabelableContext.current();

	// 4. Own wiring
	const onMouseDown = labelPress((event) => labelable.press(event));
</script>

<Part bind:ref state={fieldItemPartState(field.state, item)} {onMouseDown} user={rest} />
