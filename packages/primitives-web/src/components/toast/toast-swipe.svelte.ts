import {
	moveSwipe,
	releaseSwipe,
	startSwipe,
	swipeMovement,
	type SwipeTrack,
} from "@sohedra/primitives-core/foundation/gesture";
import type { ToastRootStore } from "@sohedra/primitives-core/toast";
import { untrack } from "svelte";
import { createAttachmentKey } from "svelte/attachments";
import { on } from "svelte/events";

import { getElementTransform, SWIPE_IGNORE_ATTRIBUTE } from "../../foundation/gesture/index.js";
import {
	changePointerCapture,
	closest,
	contains,
	getPointerType,
	getTarget,
	ownerDocument,
	type Props,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { TOAST_SWIPE_IGNORE_ATTRIBUTE, ToastRootCssVariables } from "./toast-attributes.js";

/** What a press on these never starts a swipe from (their own interactions win). */
const SWIPE_IGNORE_SELECTOR = `button,a,input,textarea,[role="button"],[${TOAST_SWIPE_IGNORE_ATTRIBUTE}],[${SWIPE_IGNORE_ATTRIBUTE}]`;

/** Toast.Root's swipe: its props, and a reset for a new lifecycle of the same element. */
export interface ToastSwipe {
	/** For the root element: the pointer handlers and the gesture's attachment. */
	readonly props: Props;
	/** Returns the element to rest, for a new lifecycle (the gesture state of the last one goes). */
	reset(): void;
}

/**
 * Swipe-to-dismiss on a toast: a primary press away from interactive children captures the
 * pointer, each move runs core's swipe math and writes the drag onto the element, and the release
 * closes the toast or snaps it back.
 */
export function useToastSwipe(root: ToastRootStore<WebTypes>): ToastSwipe {
	const swipe = root.swipe;
	const enabled = $derived(root.swipeDirections.length > 0);

	// Local bookkeeping: the element, the gesture in progress and the inline styles it replaced.
	let element: HTMLElement | null = null;
	let track: SwipeTrack | null = null;
	let pointerId: number | null = null;
	let stopListening: AbortController | null = null;
	let snapshot: [transition: string, transform: string] | null = null;

	/** Writes the drag onto the element: frozen at its drag position while swiping. */
	function writeStyles(swiping: boolean) {
		if (!element) {
			return;
		}
		const style = element.style;
		if (swiping) {
			snapshot ??= [style.transition, style.transform];
			style.transition = "none";
		} else if (snapshot) {
			[style.transition, style.transform] = snapshot;
			snapshot = null;
		}
		const movement = track ? swipeMovement(track) : { x: 0, y: 0 };
		if (swiping && track) {
			style.transform = `translateX(${track.offset.x}px) translateY(${track.offset.y}px) scale(${track.initial.scale})`;
		}
		style.setProperty(ToastRootCssVariables.swipeMovementX, `${movement.x}px`);
		style.setProperty(ToastRootCssVariables.swipeMovementY, `${movement.y}px`);
	}

	// The element's handler and the document's listener both call this: the document hears a
	// release away from the element (no capture), the element one stopped before it bubbles up.
	// The second call finds no pointer and returns.
	function end(event: PointerEvent) {
		if (event.pointerId !== pointerId || !track) {
			return;
		}
		pointerId = null;
		stopListening?.abort();
		stopListening = null;
		const directions = root.swipeDirections;
		const dismissDirection = releaseSwipe(track, directions, event.type === "pointercancel");
		if (!dismissDirection) {
			// Back to where it rested.
			track = { ...track, offset: { x: track.initial.x, y: track.initial.y } };
		}
		writeStyles(false);
		swipe.end(dismissDirection);
		if (dismissDirection) {
			root.close();
		}
	}

	function onpointerdown(event: PointerEvent) {
		if (event.button !== 0) {
			return;
		}
		root.pressed(getPointerType(event));
		if (closest(getTarget(event) as Node | null, SWIPE_IGNORE_SELECTOR)) {
			return;
		}
		const current = event.currentTarget as HTMLElement;
		element = current;
		track = startSwipe({ x: event.clientX, y: event.clientY }, getElementTransform(current));
		pointerId = event.pointerId;
		writeStyles(true);
		swipe.start();
		root.swipeStarted();

		stopListening?.abort();
		stopListening = new AbortController();
		const doc = ownerDocument(current);
		// Native: `on` would add these pointer listeners a microtask late, after a quick release.
		doc.addEventListener("pointerup", end, { signal: stopListening.signal });
		doc.addEventListener("pointercancel", end, { signal: stopListening.signal });
		changePointerCapture(current, event.pointerId, "setPointerCapture");
	}

	function onpointermove(event: PointerEvent) {
		if (event.pointerId !== pointerId || !track) {
			return;
		}
		// Keeps Safari from selecting text.
		event.preventDefault();
		const previous = track.direction;
		track = moveSwipe(
			track,
			{
				x: event.clientX,
				y: event.clientY,
				movementX: event.movementX,
				movementY: event.movementY,
			},
			root.swipeDirections,
		);
		if (track.direction !== previous) {
			swipe.directionChanged(track.direction);
		}
		writeStyles(true);
	}

	const GESTURE = createAttachmentKey();

	/**
	 * Starts the element at rest, and blocks native scrolling while a touch drags it: iOS ignores
	 * `preventDefault` on `pointermove`, so a non-passive `touchmove` listener does it.
	 */
	function attachGesture(node: HTMLElement) {
		element = node;
		untrack(() => writeStyles(false));
		const off = on(
			node,
			"touchmove",
			(event: TouchEvent) => {
				if (pointerId !== null && contains(node, getTarget(event) as Element | null)) {
					event.preventDefault();
				}
			},
			{ passive: false },
		);
		return () => {
			off();
			stopListening?.abort();
			stopListening = null;
			if (element === node) {
				element = null;
			}
		};
	}

	return {
		get props(): Props {
			return {
				onpointerdown: enabled ? onpointerdown : undefined,
				onpointermove: enabled ? onpointermove : undefined,
				onpointerup: enabled ? end : undefined,
				onpointercancel: enabled ? end : undefined,
				[GESTURE]: attachGesture,
			};
		},
		reset() {
			track = null;
			pointerId = null;
			stopListening?.abort();
			stopListening = null;
			writeStyles(false);
			swipe.reset();
		},
	};
}
