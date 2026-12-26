<!--
  @component
  A label for the field's control, which a press on it presses. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { fieldItemPartState } from "@sohedra/primitives-core/field";
	import { elementOf } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { InLabelContext } from "../../foundation/button/index.js";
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
	const pressables = new Set<OpenTUIElement>();
	InLabelContext.set(pressables);

	// 4. Own wiring
	function onMouseDown(event: MouseEvent) {
		if (event.button !== 0) return;
		const target = elementOf(event.target);
		// A press on a switch or a button in the label is that part's own.
		for (const pressable of pressables) {
			if (pressable.contains(target)) return;
		}
		labelable.press(event);
		// Else OpenTUI puts focus on what is around the label, a scrollbox say.
		event.preventDefault();
	}
</script>

<Part bind:ref state={fieldItemPartState(field.state, item)} {onMouseDown} user={rest} />
