<!--
  @component
  A container for the popover contents. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Part } from "../../foundation/kernel/index.js";
	import {
		PopoverPopupContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverPopupProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Popup");
	const popup = popover.popup;
	const positioner = PopoverPositionerContext.get("Popover.Popup");
	PopoverPopupContext.set(popover);

	// 4. Own wiring
	function attach(node: LynxElement) {
		popup.setPopupElement(node);
		return () => popup.setPopupElement(null);
	}
</script>

<!-- Visible overflow, so the arrow shows past the popup's edge. -->
<Part
	bind:ref
	state={positioner.popupState}
	style="overflow: visible"
	{@attach attach}
	user={rest}
/>
