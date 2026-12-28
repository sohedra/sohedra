import type { MouseEvent, Renderable } from "@opentui/core";
import type { MenuRootView } from "@sohedra/primitives-core/menu";

import { isMouseOver, type OpenTUITypes } from "../../foundation/kernel/index.js";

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
