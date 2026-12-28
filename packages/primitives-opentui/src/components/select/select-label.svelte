<!--
  @component
  A label for the select. A press on it puts focus on the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { elementOf } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { InLabelContext } from "../../foundation/button/index.js";
	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");
	const pressables = new Set<OpenTUIElement>();
	InLabelContext.set(pressables);

	// 4. Own wiring
	const { focus } = usePlatform();
	function onMouseDown(event: MouseEvent) {
		if (event.button !== 0) return;
		const target = elementOf(event.target);
		// A press on a button in the label is that button's own.
		for (const pressable of pressables) {
			if (pressable.contains(target)) return;
		}
		if (select.triggerElement) focus.focus(select.triggerElement);
		// Else OpenTUI puts focus on what is around the label, a scrollbox say.
		event.preventDefault();
	}
</script>

<Part bind:ref state={select.field.state} {onMouseDown} user={rest} />
