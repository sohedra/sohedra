<!--
  @component
  A box that closes the popover when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { useClosePart } from "@sohedra/primitives-core/foundation/popup";
	import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";

	import { readPressKey } from "../../foundation/press/index.js";
	import { PopoverPopupContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverCloseProps } from "./popover-types.js";

	// 1. Props
	let { disabled = false, children, ...rest }: PopoverCloseProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Close");
	const popup = PopoverPopupContext.getOr(null);

	// 3. Shared behaviours
	// Counted by the Popup it is in (a modal popover traps focus only with a Close part inside).
	useClosePart(popup);

	// 4. Own wiring
	function press(event: KeyEvent | MouseEvent) {
		popover.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	}

	function onKeyDown(key: KeyEvent) {
		const pressKey = readPressKey(key);
		if (!pressKey || !pressesOnKey(pressKey, "whole", { native: false, composite: false })) return;
		key.preventDefault();
		press(key);
	}

	// A press counts as a click only if it ends on the Close it began on; leaving it ends it.
	let pressed = false;

	function onMouseDown(event: MouseEvent) {
		pressed = event.button === 0;
	}

	function onMouseUp(event: MouseEvent) {
		if (pressed && event.button === 0) press(event);
		pressed = false;
	}

	function onMouseOut() {
		pressed = false;
	}
</script>

<box {...rest} focusable={!disabled} {onKeyDown} {onMouseDown} {onMouseUp} {onMouseOut}
	>{@render children?.({ state: popover.closeState })}</box
>
