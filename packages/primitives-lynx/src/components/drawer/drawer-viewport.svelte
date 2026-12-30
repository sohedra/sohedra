<!--
  @component
  A positioning container for the drawer popup, over the whole page. Renders a `<view>` element.
-->
<script lang="ts">
	import { attachmentProps, keepLayout, Part } from "../../foundation/kernel/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { drawerViewportStateMapping } from "./drawer-attributes.js";
	import {
		DrawerRootContext,
		DrawerSwipeContext,
		DrawerViewportContext,
	} from "./drawer-context.js";
	import type { DrawerViewportProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerViewportProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Viewport");
	const dialog = drawer.dialog;
	DialogPortalContext.get("Drawer.Viewport");
	const swipe = DrawerSwipeContext.get("Drawer.Viewport");
	DrawerViewportContext.set(true);

	// 4. Own wiring
	// Snap points are measured in it.
	const own = attachmentProps((element) => {
		drawer.setViewportElement(element);
		return () => drawer.setViewportElement(null);
	});
	const cover = "position: absolute; left: 0; top: 0; width: 100vw; height: 100vh";
	// Only an open modal one keeps the taps beside the popup from the page.
	const after = $derived({ "event-through": !dialog.popup.open || dialog.modal !== true });
</script>

<Part
	bind:ref
	state={dialog.viewportState}
	attrs={drawerViewportStateMapping}
	style={cover}
	onlayoutchange={keepLayout}
	{...own}
	{...swipe.props}
	user={rest}
	{after}
	hidden={!dialog.popup.mounted}
/>
