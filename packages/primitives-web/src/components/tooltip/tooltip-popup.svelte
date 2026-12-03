<!--
  @component
  A container for the tooltip contents. Renders a `<div>` element.
-->
<script lang="ts">
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { TooltipPositionerContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipPopupProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipPopupProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Popup");
	const positioner = TooltipPositionerContext.get("Tooltip.Popup");

	// 3. Shared behaviours
	const popup = usePopupElement(tooltip.popup, () => ({ id: undefined }));
</script>

<Part
	tag="div"
	bind:ref
	state={tooltip.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	{...popup.props}
	{...FOCUSABLE_POPUP_PROPS}
	style={popup.style}
	user={rest}
/>
