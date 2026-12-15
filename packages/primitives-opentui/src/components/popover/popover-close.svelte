<!--
  @component
  A box that closes the popover when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { useClosePart } from "@sohedra/primitives-core/foundation/popup";

	import { useButton } from "../../foundation/button/index.js";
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

	const button = useButton(() => ({ disabled, onPress: press }));

	// 4. Own wiring
	function press(event: KeyEvent | MouseEvent) {
		popover.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	}
</script>

<box {...rest} {...button.props}>{@render children?.({ state: popover.closeState })}</box>
