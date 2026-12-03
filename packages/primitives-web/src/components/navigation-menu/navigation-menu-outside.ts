// Whether focus moving from one element to another left the navigation menu: its Root, its Popup
// and the popups nested in it.
import type { NavigationMenuStore } from "@sohedra/primitives-core/navigation-menu";

import { contains, type WebTypes } from "../../foundation/kernel/index.js";

/** Whether focus moving from `currentTarget` to `relatedTarget` left the menu and its popups. */
export function isOutsideMenuEvent(
	store: NavigationMenuStore<unknown, WebTypes>,
	currentTarget: Element | null,
	relatedTarget: Element | null,
): boolean {
	const popup = store.popup.popupElement as HTMLElement | null;
	const root = store.rootElement as HTMLElement | null;
	const tree = store.popup.tree;
	const inOpenChild = tree
		? tree
				.children(store.treeNodeId)
				.some((node) =>
					contains(node.context?.positionerElement as Element | null | undefined, relatedTarget),
				)
		: false;
	if (!popup) {
		return !contains(root, relatedTarget) && !inOpenChild;
	}
	return (
		!contains(popup, currentTarget) &&
		!contains(popup, relatedTarget) &&
		!contains(root, relatedTarget) &&
		!inOpenChild
	);
}

/**
 * The side of the trigger a popup sits on, for the safe polygon of an inline Viewport, which no
 * Positioner places.
 */
export function placementBetween(
	trigger: Element,
	floating: Element,
): "top" | "right" | "bottom" | "left" {
	const reference = trigger.getBoundingClientRect();
	const popup = floating.getBoundingClientRect();
	const deltaX = popup.left + popup.width / 2 - (reference.left + reference.width / 2);
	const deltaY = popup.top + popup.height / 2 - (reference.top + reference.height / 2);
	if (Math.abs(deltaX) >= Math.abs(deltaY)) {
		return deltaX >= 0 ? "right" : "left";
	}
	return deltaY >= 0 ? "bottom" : "top";
}

/** Where the trigger's pointer block applies: its list, unless a nested menu has a Positioner. */
export function pointerBlockScope(
	trigger: Element | null,
	nested: boolean,
	hasPositioner: boolean,
): HTMLElement | null {
	if (nested && hasPositioner) {
		return null;
	}
	return (trigger?.closest("ul") as HTMLElement | null) ?? null;
}
