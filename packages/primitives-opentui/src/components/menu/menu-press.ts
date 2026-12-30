import type { MouseEvent, Renderable } from "@opentui/core";
import type { MenuRootView } from "@sohedra/primitives-core/menu";
import { useRenderer } from "@sohedra/svelte-opentui";

import { isMouseOver, type OpenTUITypes, usePlatform } from "../../foundation/kernel/index.js";
import { passRightClick, RIGHT_BUTTON } from "../context-menu/context-menu-areas.js";

/** Whether the mouse is on one of the menus open with `menu`: its submenus, or a menubar's other menus. */
export function isOverMenuTree(menu: MenuRootView<OpenTUITypes>, event: MouseEvent): boolean {
	const { popup, parent } = menu;
	// A menubar's menus have a tree of their own.
	const nodes = parent.type === "menubar" ? popup.tree?.nodes : popup.tree?.children(popup.nodeId);
	return (nodes ?? []).some(({ context }) => {
		const element = context?.open ? context.positionerElement : null;
		// Boundary: a positioner is a box, or what a `render` snippet put in its place.
		return element && isMouseOver(event, element.renderable as Renderable);
	});
}

/**
 * What a press on a menu's backdrop does. It closes the menu alone: a popup around it doesn't take it as outside
 * itself. A right click goes on to the context menu of what is below. Call it while the part starts.
 */
export function useMenuBackdropPress(
	menu: MenuRootView<OpenTUITypes>,
): (event: MouseEvent) => void {
	const renderer = useRenderer();
	const { scheduler } = usePlatform();
	return (event) => {
		menu.popup.dismiss.claimPress(event, menu.popup.positionerElement);
		if (event.button === RIGHT_BUTTON) {
			passRightClick(renderer, scheduler, event);
		}
	};
}
