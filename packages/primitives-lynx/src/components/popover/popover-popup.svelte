<!--
  @component
  A container for the popover contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { usePopupElement, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import {
		PopoverPopupContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: PopoverPopupProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Popup");
	const positioner = PopoverPositionerContext.get("Popover.Popup");
	PopoverPopupContext.set(popover);

	// 3. Shared behaviours
	const element = usePopupElement(popover.popup, () => ({
		initialFocus,
		finalFocus,
		startsAtControl: true,
	}));
</script>

<!-- Visible overflow, so the arrow shows past the popup's edge. -->
<Part
	bind:ref
	state={positioner.popupState}
	attrs={popupTransitionStateMapping}
	style="overflow: visible"
	{...element.props}
	user={rest}
/>
