<!--
  @component
  A container for the drawer contents. Renders a `<view>` element.
-->
<script lang="ts">
	import { error } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { DrawerPopupClasses, drawerPopupStateMapping } from "./drawer-attributes.js";
	import {
		DrawerRootContext,
		DrawerSwipeContext,
		DrawerViewportContext,
	} from "./drawer-context.js";
	import { useDrawerPopupLayout } from "./drawer-popup-layout.svelte.js";
	import type { DrawerPopupProps } from "./drawer-types.js";

	// 1. Props
	let { initialFocus, finalFocus, ref = $bindable(null), ...rest }: DrawerPopupProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Popup");
	const dialog = drawer.dialog;
	DialogPortalContext.get("Drawer.Popup");
	const swipe = DrawerSwipeContext.get("Drawer.Popup");
	// Popups rendered in the Popup are the drawer's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);
	if (!DrawerViewportContext.current()) {
		error(
			"<Drawer.Popup> expected to be rendered within <Drawer.Viewport>. Without it nothing hears a",
			"swipe on the drawer. Wrap <Drawer.Popup> in <Drawer.Viewport>.",
		);
	}

	// 3. Shared behaviours
	const layout = useDrawerPopupLayout(drawer);
	const element = usePopupElement(dialog.popup, () => ({
		initialFocus,
		finalFocus,
		startsAtControl: true,
		isHeld: layout.isWaiting,
	}));

	// 4. Own wiring
	const state = $derived(
		layout.isWaiting
			? { ...drawer.popupState, transitionStatus: "starting" as const }
			: drawer.popupState,
	);
	// The popup takes its taps, in a layer that lets them through.
	const after = { "event-through": false };
</script>

<Part
	bind:ref
	{state}
	attrs={drawerPopupStateMapping}
	class={swipe.isDismissal ? DrawerPopupClasses.swipeDismiss : undefined}
	{...element.props}
	onlayoutchange={layout.onlayoutchange}
	style={`${layout.style}; ${swipe.popupStyle}`}
	user={rest}
	{after}
	hidden={!dialog.popup.mounted}
/>
