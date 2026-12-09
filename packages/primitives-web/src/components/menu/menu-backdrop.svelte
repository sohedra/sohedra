<!--
  @component
  An overlay displayed beneath the menu popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { attachmentProps, attachRef } from "../../foundation/kernel/index.js";
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuRootContext } from "./menu-context.js";
	import type { MenuBackdropProps } from "./menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: MenuBackdropProps = $props();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Backdrop");
	const contextMenu = ContextMenuRootContext.getOr(null);

	// 4. Own wiring
	// A context menu's backdrop keeps the native context menu closed over it.
	const own = contextMenu
		? attachmentProps(attachRef<HTMLElement>(contextMenu.setBackdrop))
		: undefined;
</script>

<!-- A hover-opened menu's backdrop lets the pointer through, so the trigger stays hoverable. -->
<PopupBackdrop
	bind:ref
	state={menu.backdropState}
	attrs={popupTransitionStateMapping}
	mounted={menu.popup.mounted}
	passPointer={menu.popup.openChangeReason === REASONS.triggerHover}
	{own}
	user={rest}
/>
