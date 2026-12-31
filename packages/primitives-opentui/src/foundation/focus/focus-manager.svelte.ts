import type { Renderable } from "@opentui/core";
import {
	PopupFocus,
	type PopupFocusFacts,
	type PopupFocusView,
} from "@sohedra/primitives-core/foundation/focus";
import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

import {
	addPopupTab,
	isWithin,
	type OpenTUITypes,
	skipInTabOrder,
	tabStops,
	usePlatform,
} from "../kernel/index.js";
import type { FocusManagerOptions } from "./focus-types.js";

/** Boundary: a popup and its trigger are boxes, or what a `render` snippet put in their place. */
const renderableOf = (element: OpenTUIElement | null) =>
	(element?.renderable ?? null) as Renderable | null;

/** Whether `element` is in the app and shown: OpenTUI gives focus to a hidden one too. */
function isShown(element: OpenTUIElement): boolean {
	let at = renderableOf(element);
	if (!at || at.isDestroyed) return false;
	for (; at; at = at.parent) {
		if (!at.visible) return false;
	}
	return true;
}

/** Whether `value` is an element: a focus prop also takes `true`, `false` and `null`. */
function isElement(value: unknown): value is OpenTUIElement {
	return typeof value === "object" && value !== null && "renderable" in value;
}

/**
 * A popup's focus: it goes in as the popup opens and back as it closes, and Tab goes through the
 * popup, or stays in one that traps it. Call it while the Popup part starts; the popup's box, which
 * takes focus when nothing in it can, must be focusable.
 */
export function useFocusManager(
	popup: PopupFocusView<OpenTUITypes>,
	options: () => FocusManagerOptions,
): void {
	const renderer = useRenderer();
	const platform = usePlatform();
	const facts: PopupFocusFacts<OpenTUITypes> = {
		firstStop(container) {
			const renderable = renderableOf(container);
			const [first] = renderable ? tabStops(renderable) : [];
			return elementOf(first ?? null);
		},
		elementOf: (value) => (isElement(value) ? value : null),
		isAttached: isShown,
		inputOf({ event }) {
			// Boundary: a key has a name and a press a button; a change from code has no event.
			if (typeof event !== "object" || event === null) return "";
			return "name" in event ? "keyboard" : "mouse";
		},
		whenShown: platform.scheduler.microtask,
		whenHidden: platform.scheduler.microtask,
	};
	const focus = new PopupFocus<OpenTUITypes>(options, { popup, platform, facts });
	focus.connect();
	// Focus left in the closed popup, with `finalFocus={false}`, goes: OpenTUI leaves a hidden box the keys.
	$effect(() => {
		if (popup.open) return;
		return platform.scheduler.microtask(() => {
			const focused = renderer.currentFocusedRenderable;
			const container = renderableOf(popup.popupElement);
			if (container && isWithin(focused, container)) {
				focused?.blur();
			}
		});
	});

	// While it is mounted, the popup has its place in the Tab order, and its box, which takes focus but
	// from Tab, has none.
	$effect(() => {
		const container = renderableOf(popup.popupElement);
		if (popup.focusManagerDisabled || !container) return;
		const leaveOrder = addPopupTab(renderer, {
			container,
			isOpen: () => popup.open,
			traps: () => popup.focusManagerModal,
			isNestedIn: (other) =>
				(popup.tree?.ancestors(popup.nodeId) ?? []).some(
					({ context }) => renderableOf(context?.popupElement ?? null) === other,
				),
			trigger: () => renderableOf(popup.anchorElement),
		});
		const show = skipInTabOrder(container, () => true);
		return () => {
			leaveOrder();
			show();
		};
	});
}
