<!--
  @component
  A container for the drawer contents. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { useLiesInPortal } from "../dialog/dialog-popup-place.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import { useDrawerPopupLayout } from "./drawer-popup-layout.svelte.js";
	import { useDrawerSwipe } from "./drawer-swipe.svelte.js";
	import type { DrawerPopupProps } from "./drawer-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: DrawerPopupProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Popup");
	const dialog = drawer.dialog;
	DialogPortalContext.get("Drawer.Popup");
	// Popups rendered in the Popup are the drawer's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);

	// 3. Shared behaviours
	const swipe = useDrawerSwipe(drawer);
	const layout = useDrawerPopupLayout(drawer, swipe);
	const element = usePopupElement(dialog.popup, () => ({
		initialFocus,
		finalFocus,
	}));
	const liesInPortal = useLiesInPortal(dialog);
</script>

<Part
	bind:ref
	state={drawer.popupState}
	focusable
	position={liesInPortal() ? "absolute" : undefined}
	{...swipe.props}
	{@attach element.attach}
	user={rest}
	after={layout.after}
	hidden={!dialog.popup.mounted}
/>
