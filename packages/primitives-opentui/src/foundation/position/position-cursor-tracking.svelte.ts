// A popup that follows the mouse in the terminal: the mouse on the app and on the triggers, turned into
// the cell its Positioner places against. Core's cursor tracking decides whether a cell is taken.
import type { MouseEvent, Renderable } from "@opentui/core";
import { elementOf, useRenderer } from "@sohedra/svelte-opentui";
import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
import { untrack } from "svelte";
import { on } from "svelte/events";

import { isMouseOver, type Props } from "../kernel/index.js";
import type {
	CursorAnchor,
	CursorTrackingOptions,
	CursorView,
	TrackedPopupView,
} from "./position-types.js";

/** Whether the popup was opened by something without a place, as focus is. */
function openedWithoutMouse({ openEvent }: TrackedPopupView): boolean {
	return !(typeof openEvent === "object" && openEvent !== null && "button" in openEvent);
}

/** The mouse's cell on the axis the popup follows; the place of `trigger` on the other. */
function anchorAt(
	{ x, y }: MouseEvent,
	trigger: OpenTUIElement | null,
	cursor: CursorView,
): CursorAnchor {
	// Boundary: a trigger is a box, laid out by the time the mouse is on it.
	const box = (trigger?.renderable ?? null) as Renderable | null;
	const followsX = cursor.axis !== "y" || !box;
	const followsY = cursor.axis !== "x" || !box;
	return {
		cursorBox: {
			x: followsX ? x : box.screenX,
			y: followsY ? y : box.screenY,
			width: followsX ? 1 : box.width,
			height: followsY ? 1 : box.height,
		},
	};
}

/** The Root's side: while the popup follows the mouse, tells it of the mouse anywhere in the app. */
export function useCursorTracking(popup: TrackedPopupView, cursor: CursorView): void {
	// Boundary: an app that `render` started has its root element.
	const root = elementOf(useRenderer().root)!;
	// The mouse in the app, while the popup follows it.
	$effect(() => {
		// The store asks for the mouse to be followed over the app again.
		void cursor.rejoins;
		if (!cursor.enabled || !cursor.followsPage) return;
		const onMouseMove = (event: MouseEvent) => {
			const floating = (popup.positionerElement?.renderable ?? null) as Renderable | null;
			// On the popup it is followed no more, unless that leaves the mouse to what is below.
			if (floating && isMouseOver(event, floating) && !popup.positionerIgnoresPointer) return;
			cursor.overPage(
				() => anchorAt(event, popup.anchorElement, cursor),
				openedWithoutMouse(popup),
			);
		};
		cursor.setFollowingPage(true);
		// Boundary: Svelte's `on` names the DOM's types; the binding's elements take OpenTUI's events.
		const off = on(root as never, "MouseMove", onMouseMove as never);
		return () => {
			off();
			cursor.setFollowingPage(false);
		};
	});
	// Gives the popup its trigger back once it follows no more.
	$effect(() => {
		if (cursor.enabled) return cursor.release;
	});
	// One that Tab opened lies at its trigger, not where the mouse was last.
	$effect(() => {
		if (cursor.enabled && popup.open && openedWithoutMouse(popup)) {
			untrack(cursor.release);
		}
	});
}

/** A trigger's side: tells the popup of the mouse on it, before the popup is open. */
export function useCursorTrackingTrigger(options: () => CursorTrackingOptions): {
	readonly props: Props;
} {
	function onMouseMove(event: MouseEvent) {
		const { popup, cursor, enabled, triggerElement } = options();
		if (!enabled) return;
		cursor.pointerSeen("mouse");
		cursor.overTrigger(() => anchorAt(event, triggerElement, cursor), openedWithoutMouse(popup));
	}
	return { props: { onMouseOver: onMouseMove, onMouseMove } };
}
