<!--
  @component
  A label for the select. A press on it puts focus on the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent, Renderable } from "@opentui/core";

	import { Part, usePlatform } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");

	// 4. Own wiring
	const { focus } = usePlatform();
	function onMouseUp(event: MouseEvent) {
		// A press on a control in the label is that control's own.
		for (let at: Renderable | null = event.target; at && at !== ref?.renderable; at = at.parent) {
			if (at.focusable) return;
		}
		if (select.triggerElement && !select.disabled) focus.focus(select.triggerElement);
	}
</script>

<Part bind:ref state={select.field.state} {onMouseUp} user={rest} />
