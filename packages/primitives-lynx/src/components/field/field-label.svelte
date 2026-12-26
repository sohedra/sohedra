<!--
  @component
  A label for the field's control, which a press on it presses. Renders a `<view>` element.
-->
<script lang="ts">
	import { fieldItemPartState } from "@sohedra/primitives-core/field";
	import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { InLabelContext } from "../../foundation/button/index.js";
	import {
		FieldItemContext,
		FieldRootContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldLabelProps } from "./field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: FieldLabelProps = $props();

	// 2. Store and context
	const field = FieldRootContext.get("Field.Label");
	const item = FieldItemContext.current();
	const labelable = LabelableContext.current();
	const pressables = new Set<LynxElement>();
	InLabelContext.set(pressables);

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		// A press on a switch or a button in the label is that part's own.
		for (const pressable of pressables) {
			if (pressable.contains(event.target)) return;
		}
		labelable.press(event);
	}
</script>

<Part
	bind:ref
	state={fieldItemPartState(field.state, item)}
	attrs={fieldStateMapping}
	{ontap}
	user={rest}
/>
