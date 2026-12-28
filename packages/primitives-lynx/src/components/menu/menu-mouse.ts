import type { MenuRootView } from "@sohedra/primitives-core/menu";
import type { LynxElement } from "@sohedra/svelte-lynx";

import { lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";

/** How long the mouse stays on an item beside an open submenu before the item answers it, in ms. */
const STAYS_FOR = 300;

/** The item the mouse has come to, which may be on its way to an open submenu. There is one mouse. */
let arrival: {
	readonly item: LynxElement | null;
	readonly cancel: () => void;
	readonly answer: () => void;
} | null = null;

function forgetArrival(): void {
	arrival?.cancel();
	arrival = null;
}

/** The mouse left `item`, or the item is gone. */
export function mouseLeft(item: LynxElement | null): void {
	if (arrival?.item === item) {
		forgetArrival();
	}
}

/** The mouse presses `item`: it isn't on its way to anywhere else. */
export function mousePressed(item: LynxElement | null): void {
	if (arrival?.item !== item) return;
	const { answer } = arrival;
	forgetArrival();
	answer();
}

/**
 * The mouse is on `item`, one of the menu's. While the submenu of another item is open it may only cross
 * this one on its way there: `answer` runs once it has stayed, else at once.
 */
export function mouseArrived(
	{ popup }: MenuRootView<LynxTypes>,
	item: LynxElement | null,
	answer: () => void,
): void {
	const submenus = popup.tree?.children(popup.nodeId) ?? [];
	const mayCross =
		submenus.length > 0 && !submenus.some(({ context }) => context?.anchorElement === item);
	if (mayCross && arrival?.item === item) return;
	forgetArrival();
	if (!mayCross) {
		answer();
		return;
	}
	const cancel = lynxPlatform.scheduler.timeout(() => {
		arrival = null;
		answer();
	}, STAYS_FOR);
	arrival = { item, cancel, answer };
}
