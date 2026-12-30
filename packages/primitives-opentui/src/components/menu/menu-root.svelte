<!--
  @component
  Groups all parts of the menu. Doesn't render its own element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import {
		bound,
		createChangeEventDetails,
		REASONS,
		sohedraId,
		watch,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { type MenuParent, MenuStore } from "@sohedra/primitives-core/menu";

	import { DirectionContext, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { terminalListFocus } from "../../foundation/list/index.js";
	import { PopupNodeContext } from "../../foundation/popup-base/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenubarContext } from "../menubar/menubar-context.js";
	import { MenuFilterProviderContext, MenuParentContext, MenuRootContext } from "./menu-context.js";
	import { useMenuFilterSubmenu } from "./menu-filter-submenu.js";
	import type { MenuRootProps } from "./menu-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		onOpenChangeComplete,
		onItemHighlighted,
		disabled,
		modal,
		loopFocus,
		orientation,
		closeParentOnEsc,
		highlightItemOnHover,
		handle,
		triggerId,
		defaultTriggerId,
		children,
	}: MenuRootProps<Payload> = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = DirectionContext.current();
	// Menu.SubmenuRoot or ContextMenu.Root names this Root's parent; a Root inside a menubar is its child,
	// and any other is a menu of its own. Its descendants start afresh.
	const menubar = MenubarContext.getOr(null);
	const parent: MenuParent<OpenTUITypes> =
		MenuParentContext.getOr(null) ?? (menubar ? { type: "menubar", menubar } : { type: undefined });
	MenuParentContext.set(null);
	// Menu.FilterProvider directly around makes this menu filterable, and only this one.
	const filter = MenuFilterProviderContext.current();
	MenuFilterProviderContext.set(null);
	const parentNodeId = PopupNodeContext.getOr(null);
	const deps = usePopupRootDeps(sohedraId(uid, "popup"));
	const menu = new MenuStore<Payload, OpenTUITypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			disabled,
			modal,
			highlightItemOnHover,
			onItemHighlighted,
			orientation,
			loopFocus,
			closeParentOnEsc,
			rtl: direction.direction === "rtl",
			handle,
		}),
		{
			...deps,
			open: bound(
				() => open,
				(next) => (open = next),
			),
			parent,
			inContextMenu: ContextMenuRootContext.getOr(null) !== null,
			rootId: sohedraId(uid),
			parentNodeId,
			filter,
			listFocus: terminalListFocus,
		},
	);
	menu.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	MenuRootContext.set(menu);

	// 3. Shared behaviours
	usePopupRoot(menu.popup);
	useMenuFilterSubmenu(menu, deps.platform);

	// 4. Own wiring
	const { tree, focus } = deps.platform;
	// Focus that leaves the trigger and the popup ends what was being typed.
	watch(
		() => focus.record.element,
		(element) =>
			menu.typeaheadFocusOut(
				tree.contains(menu.triggerElement, element) ||
					tree.contains(menu.popup.positionerElement, element),
			),
		{ lazy: true },
	);

	/** Closes the menu. */
	export function close(): void {
		menu.close(createChangeEventDetails(REASONS.imperativeAction, deps.platform.events.none()));
	}

	/**
	 * Ends the closing phase after an externally controlled closing animation finishes. Call
	 * `preventUnmountOnClose()` in `onOpenChange` first.
	 */
	export function unmount(): void {
		menu.popup.unmount();
	}
</script>

{@render children?.({ payload: menu.popup.payload })}
