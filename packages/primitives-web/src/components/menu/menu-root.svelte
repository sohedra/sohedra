<!--
  @component
  Groups all parts of the menu. Doesn't render its own HTML element.

  Close or unmount it imperatively with `bind:this` and `close()` / `unmount()`.
-->
<script lang="ts" generics="Payload = unknown">
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { type MenuParent, MenuStore } from "@sohedra/primitives-core/menu";
	import { untrack } from "svelte";

	import {
		createChangeEventDetails,
		DirectionContext,
		fallbackEvent,
		isHTMLElement,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { webListFocus } from "../../foundation/list/index.js";
	import { PopupNodeContext, PopupTreeContext } from "../../foundation/popup-base/index.js";
	import { usePopupRoot, usePopupRootDeps } from "../../foundation/popup/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenubarContext } from "../menubar/menubar-context.js";
	import {
		MenuFilterProviderContext,
		MenuFilterSubmenuContext,
		MenuParentContext,
		MenuRootContext,
	} from "./menu-context.js";
	import { useMenuFilterSubmenu } from "./menu-filter-submenu.svelte.js";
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
	// Menu.SubmenuRoot or ContextMenu.Root names this Root's parent; a Root inside a menubar is its
	// menu; any other is a menu of its own. Its descendants start afresh.
	const menubar = MenubarContext.getOr(null);
	const parent: MenuParent<WebTypes> =
		MenuParentContext.getOr(null) ?? (menubar ? { type: "menubar", menubar } : { type: undefined });
	MenuParentContext.set(null);
	// Menu.FilterProvider directly around makes this menu filterable, and only this one.
	const filter = MenuFilterProviderContext.getOr(null);
	MenuFilterProviderContext.set(null);
	const parentNodeId = PopupNodeContext.getOr(null);

	const menu = new MenuStore<Payload, WebTypes>(
		() => ({
			defaultOpen,
			triggerId,
			defaultTriggerId,
			onOpenChange,
			onOpenChangeComplete,
			disabled,
			modal,
			highlightItemOnHover,
			// Items render HTML elements: a highlight reports one, or none.
			onItemHighlighted:
				onItemHighlighted &&
				((item, details) => onItemHighlighted(isHTMLElement(item) ? item : undefined, details)),
			orientation,
			loopFocus,
			closeParentOnEsc,
			handle,
		}),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			...usePopupRootDeps(sohedraId(uid, "popup")),
			parent,
			inContextMenu: ContextMenuRootContext.getOr(null) !== null,
			rootId: sohedraId(uid),
			parentNodeId,
			rtl: () => direction.direction === "rtl",
			filter,
			listFocus: webListFocus,
			changeEvent: fallbackEvent,
		},
	);
	menu.connect();
	// A context holds one store whatever its payload type, so readers see the payload as unknown.
	MenuRootContext.set(menu);
	// Popups nested in the menu join the tree its node starts in.
	const tree = untrack(() => menu.tree);
	if (tree) {
		PopupTreeContext.set(tree);
	}

	// 3. Shared behaviours
	usePopupRoot(menu.popup);

	// 4. Own wiring
	// A filterable submenu's keys and return focus, for its trigger and popup.
	MenuFilterSubmenuContext.set(useMenuFilterSubmenu(menu, () => direction.direction === "rtl"));

	/** Closes the menu. */
	export function close(): void {
		menu.close(createChangeEventDetails(REASONS.imperativeAction, fallbackEvent()));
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
