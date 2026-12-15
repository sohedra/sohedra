<!--
  @component
  A container for the popover contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { PopoverPositionerContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let { style, children, ...rest }: PopoverPopupProps = $props();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Popup").popup;
	const positioner = PopoverPositionerContext.get("Popover.Popup");
</script>

<!-- Visible overflow, so the arrow shows past the popup's edge. -->
<view
	{...rest}
	style={["overflow: visible", style].filter(Boolean).join("; ")}
	{@attach (node) => {
		popup.setPopupElement(node);
		return () => popup.setPopupElement(null);
	}}>{@render children?.({ state: positioner.popupState })}</view
>
