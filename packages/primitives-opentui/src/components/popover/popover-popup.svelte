<!--
  @component
  A container for the popover contents. Renders a `<box>` element.
-->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import {
		PopoverPopupContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let { children, ...rest }: PopoverPopupProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Popup");
	const popup = popover.popup;
	const positioner = PopoverPositionerContext.get("Popover.Popup");
	PopoverPopupContext.set(popover);
</script>

<box
	{...rest}
	{@attach (node: OpenTUIElement) => {
		popup.setPopupElement(node);
		return () => popup.setPopupElement(null);
	}}>{@render children?.({ state: positioner.popupState })}</box
>
