<!--
  @component
  A container for the drawer contents. Renders a `<div>` element.
-->
<script lang="ts">
	import { partId } from "@sohedra/primitives-core/foundation/kernel";

	import { createEnclosedCompositeKeyStop } from "../../foundation/composite/index.js";
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import { mergePropsN, mergeStyles, Part } from "../../foundation/kernel/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupElement } from "../../foundation/popup/index.js";
	import { DialogPortalContext } from "../dialog/dialog-context.js";
	import { MenuPositionerContext } from "../menu/menu-context.js";
	import { drawerPopupStateMapping } from "./drawer-attributes.js";
	import { DrawerRootContext, DrawerViewportContext } from "./drawer-context.js";
	import { useDrawerPopupLayout } from "./drawer-popup-layout.svelte.js";
	import type { DrawerPopupProps } from "./drawer-types.js";

	// 1. Props
	let { id, initialFocus, finalFocus, ref = $bindable(null), ...rest }: DrawerPopupProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Popup");
	const dialog = drawer.dialog;
	DialogPortalContext.get("Drawer.Popup");
	// Popups rendered in the Popup are the drawer's children in the popup tree.
	PopupNodeContext.set(dialog.popup.nodeId!);

	// A dialog inside a menu keeps the menu's keys from it.
	const insideMenu = MenuPositionerContext.getOr(null) !== null;

	// 3. Shared behaviours
	const popup = usePopupElement(dialog.popup, () => ({
		id: id ?? undefined,
		initialFocus,
		finalFocus,
	}));
	// The Popup inside a Drawer.Viewport, which runs its swipe, or alone.
	const layout = useDrawerPopupLayout(drawer, { inViewport: DrawerViewportContext.current() });

	// 4. Own wiring
	// The dismissal's handlers and the composite keys kept inside handle the same events.
	const own = mergePropsN([
		popup.props,
		createEnclosedCompositeKeyStop({ insideMenu }),
		layout.props,
	]);
	const style = $derived(mergeStyles(popup.style, layout.style));
</script>

<!-- The focus guards sit around the Popup's element, with no whitespace between them. -->
{#if popup.guarded}<span {...popup.guardBefore}></span>{/if}<Part
	tag="div"
	bind:ref
	state={drawer.popupState}
	attrs={drawerPopupStateMapping}
	{...own}
	id={partId(id, dialog.popup.defaultPopupId)}
	role={dialog.role}
	{...FOCUSABLE_POPUP_PROPS}
	aria-labelledby={dialog.titleId.current}
	aria-describedby={dialog.descriptionId.current}
	hidden={!dialog.popup.mounted}
	{style}
	user={rest}
/>{#if popup.guarded}<span {...popup.guardAfter}></span>{/if}
