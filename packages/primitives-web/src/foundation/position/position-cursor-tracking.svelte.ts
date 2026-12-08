// A popup that follows the cursor, on the web: the pointer over the page and over the triggers,
// turned into the virtual element its Positioner positions against. Core's cursor tracking
// decides whether a position is taken.
import type { VirtualElement } from "@floating-ui/dom";
import type { PointerType } from "@sohedra/primitives-core/foundation/kernel";
import type { PopupView } from "@sohedra/primitives-core/foundation/popup";
import type {
	CursorTracking,
	CursorTrackingAxis,
} from "@sohedra/primitives-core/foundation/position";
import { untrack } from "svelte";
import { on } from "svelte/events";

import {
	contains,
	getPointerType,
	getTarget,
	ownerWindow,
	type Props,
	type WebTypes,
} from "../kernel/index.js";

/** What the cursor wiring reads of a popup that follows the cursor. */
export type CursorTrackingPopupView = Pick<
	PopupView<WebTypes>,
	"openEvent" | "openEventType" | "anchorElement" | "positionerElement" | "positionerClaim"
>;

/** What `useCursorTrackingTrigger` returns. */
export interface CursorTrackingTrigger {
	/** For the trigger element: the pointer's type and its position over the trigger. */
	readonly props: Props;
}

function isMouseBasedEvent(event: unknown): event is MouseEvent {
	return event != null && (event as MouseEvent).clientX != null;
}

/** Whether the popup was opened by something that has no pointer position (focus). */
function openedWithoutPointer(popup: CursorTrackingPopupView): boolean {
	const openEvent = popup.openEvent;
	return openEvent != null && !isMouseBasedEvent(openEvent);
}

function hoverOpened(popup: CursorTrackingPopupView): boolean {
	const type = popup.openEventType;
	return type === "mouseenter" || type === "mousemove";
}

/**
 * A reference at the cursor on `axis`, with the other axis from the trigger. The first measure
 * keeps the cursor's offset from the trigger, so a position update (scroll, resize) moves the
 * popup with the trigger, unless the popup was opened by hovering, when it keeps following.
 */
function createVirtualElement(
	domElement: Element | null,
	data: {
		axis: CursorTrackingAxis;
		x: number | null;
		y: number | null;
		pointerType: PointerType | undefined;
		hoverOpened: () => boolean;
	},
): VirtualElement {
	let offsetX: number | null = null;
	let offsetY: number | null = null;
	let isAutoUpdateEvent = false;
	return {
		contextElement: domElement || undefined,
		getBoundingClientRect() {
			const domRect = domElement?.getBoundingClientRect() || { width: 0, height: 0, x: 0, y: 0 };
			const isXAxis = data.axis === "x" || data.axis === "both";
			const isYAxis = data.axis === "y" || data.axis === "both";
			const canTrackCursorOnAutoUpdate = data.hoverOpened() && data.pointerType !== "touch";
			const width = data.axis === "y" ? domRect.width : 0;
			const height = data.axis === "x" ? domRect.height : 0;
			let x = domRect.x;
			let y = domRect.y;
			if (offsetX == null && data.x && isXAxis) {
				offsetX = domRect.x - data.x;
			}
			if (offsetY == null && data.y && isYAxis) {
				offsetY = domRect.y - data.y;
			}
			x -= offsetX || 0;
			y -= offsetY || 0;
			if (!isAutoUpdateEvent || canTrackCursorOnAutoUpdate) {
				x = isXAxis && data.x != null ? data.x : x;
				y = isYAxis && data.y != null ? data.y : y;
			}
			isAutoUpdateEvent = true;
			return { width, height, x, y, top: y, right: x + width, bottom: y + height, left: x };
		},
	};
}

/** The reference for the pointer at `x`, `y`, against `element` or the popup's own anchor. */
function referenceAt(
	popup: CursorTrackingPopupView,
	cursor: CursorTracking<WebTypes>,
	x: number | null,
	y: number | null,
	element?: Element | null,
): () => VirtualElement {
	return () =>
		createVirtualElement(element ?? popup.anchorElement, {
			x,
			y,
			axis: cursor.axis,
			pointerType: cursor.pointerType,
			hoverOpened: () => hoverOpened(popup),
		});
}

/**
 * The Root's side of a popup that follows the cursor: while its Positioner is in the document
 * (a kept-mounted popup's while closed too), the pointer's position over the page becomes the
 * reference the Positioner positions against, until the pointer enters the popup. `cursor` is the
 * popup's cursor tracking in core, which decides whether a position is taken. Call once while the
 * Root initialises; each trigger wires its own side with {@link useCursorTrackingTrigger}.
 */
export function useCursorTracking(
	popup: CursorTrackingPopupView,
	cursor: CursorTracking<WebTypes>,
): void {
	// Follows the pointer over the page while the popup is there to follow it.
	$effect(() => {
		// The store asks for the pointer to be followed over the page again.
		void cursor.rejoins;
		const positioner = popup.positionerElement;
		if (!cursor.enabled) {
			untrack(() => cursor.release());
			return;
		}
		// A Positioner's element is cleared a microtask after it leaves the document, its claim at
		// once: the page is followed while a Positioner is there (kept mounted while closed too).
		if (!cursor.followsPage || popup.positionerClaim.current === undefined) {
			return;
		}
		if (untrack(() => openedWithoutPointer(popup))) {
			untrack(() => cursor.release());
			return;
		}
		const win = ownerWindow(positioner);
		const onMouseMove = (event: MouseEvent) => {
			if (!contains(positioner, getTarget(event) as Element | null)) {
				cursor.overPage(
					referenceAt(popup, cursor, event.clientX, event.clientY),
					openedWithoutPointer(popup),
				);
			} else {
				stop();
			}
		};
		let stopped = false;
		let off = () => {};
		const stop = () => {
			off();
			if (!stopped) {
				stopped = true;
				cursor.setFollowingPage(false);
			}
		};
		off = on(win, "mousemove", onMouseMove);
		cursor.setFollowingPage(true);
		return stop;
	});

	// The popup gets its anchor back when its Root goes away.
	$effect(() => cursor.release);
}

/**
 * A trigger's side of a popup that follows the cursor: the pointer's type, and its position over
 * the trigger, while `enabled` (the trigger gets the Root's interactions). For every trigger of the
 * popup, the ones outside its Root included. `options` is asked on each event: a detached
 * trigger's popup can change.
 */
export function useCursorTrackingTrigger(
	options: () => {
		readonly popup: CursorTrackingPopupView;
		readonly cursor: CursorTracking<WebTypes>;
		readonly enabled: boolean;
	},
): CursorTrackingTrigger {
	function onEnterOrMove(event: MouseEvent) {
		const { popup, cursor, enabled } = options();
		if (!enabled) {
			return;
		}
		cursor.overTrigger(
			referenceAt(popup, cursor, event.clientX, event.clientY, event.currentTarget as Element),
			openedWithoutPointer(popup),
		);
	}

	function onPointer(event: PointerEvent) {
		const { cursor, enabled } = options();
		if (enabled) {
			cursor.pointerSeen(getPointerType(event));
		}
	}

	return {
		props: {
			onpointerdown: onPointer,
			onpointerenter: onPointer,
			onmousemove: onEnterOrMove,
			onmouseenter: onEnterOrMove,
		},
	};
}
