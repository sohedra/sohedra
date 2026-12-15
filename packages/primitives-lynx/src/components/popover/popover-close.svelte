<!--
  @component
  A view that closes the popover when tapped. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/lynx/elements";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { useClosePart } from "@sohedra/primitives-core/foundation/popup";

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
	function ontap(event: LynxTouchEvent) {
		popover.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	}
</script>

<view {...rest} accessibility-element={true} accessibility-traits="button" {ontap}
	>{@render children?.({ state: popover.closeState })}</view
>
