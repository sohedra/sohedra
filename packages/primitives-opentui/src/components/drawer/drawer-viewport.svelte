<!--
  @component
  A positioning container for the drawer popup, over the whole screen. Renders a `<box>` element.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerViewportProps } from "./drawer-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DrawerViewportProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Viewport");
	const dialog = drawer.dialog;
	DialogPortalContext.get("Drawer.Viewport");

	// 4. Own wiring
	// Snap points are measured in it.
	const own = attachmentProps((element) => {
		drawer.setViewportElement(element);
		return () => drawer.setViewportElement(null);
	});
	const terminal = useTerminal();
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: terminal.height,
	});
</script>

<Part
	bind:ref
	state={dialog.viewportState}
	{...own}
	user={rest}
	{after}
	hidden={!dialog.popup.mounted}
/>
