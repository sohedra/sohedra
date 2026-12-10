// A thumb drag on the web, from a press on the thumb or on its track (which jumps first), and a
// wheel over the track. A press captures the pointer on the thumb, a move scrolls the viewport by
// the distance moved, a release or cancel ends it.
import type { Orientation } from "@sohedra/primitives-core/foundation/kernel";
import {
	getThumbDragScroll,
	getTrackPressScroll,
	getWheelScroll,
	type ScrollAreaStore,
} from "@sohedra/primitives-core/scroll-area";

import {
	changePointerCapture,
	contains,
	getTargetElement,
	type WebTypes,
} from "../../foundation/kernel/index.js";
import { axisElements, measureTrack, partElement } from "./scroll-area-measure.js";

type Store = ScrollAreaStore<WebTypes>;

// The scroll snapping a drag turned off, by viewport. With CSS scroll snap every scroll the drag
// makes would land on a snap point, so the thumb would jump between them; native scrollbars don't
// snap while dragging either. Putting the value back snaps the viewport again.
const savedSnapTypes = new WeakMap<HTMLElement, string>();

/** Turns the viewport's scroll snapping off for a drag; a second call during it does nothing. */
function suspendScrollSnap(viewport: HTMLElement | null): void {
	if (viewport && !savedSnapTypes.has(viewport)) {
		savedSnapTypes.set(viewport, viewport.style.scrollSnapType);
		viewport.style.scrollSnapType = "none";
	}
}

function restoreScrollSnap(viewport: HTMLElement | null): void {
	const saved = viewport ? savedSnapTypes.get(viewport) : undefined;
	if (viewport && saved !== undefined) {
		viewport.style.scrollSnapType = saved;
		savedSnapTypes.delete(viewport);
	}
}

/**
 * A primary press on the thumb or its track starts a drag of `orientation`, unless a live drag
 * still holds its pointer (a drag whose release went missing, a lost touch contact, is replaced).
 */
export function startThumbDrag(store: Store, event: PointerEvent, orientation: Orientation): void {
	if (event.button !== 0) {
		return;
	}
	const active = store.drag;
	const activeHeld =
		active !== null &&
		(axisElements(store, active.orientation).thumb?.hasPointerCapture(active.pointerId) ?? false);
	const viewport = partElement(store, "viewport");
	const started = store.startDrag(
		{
			pointerId: event.pointerId,
			orientation,
			startX: event.clientX,
			startY: event.clientY,
			startScrollTop: viewport?.scrollTop ?? 0,
			startScrollLeft: viewport?.scrollLeft ?? 0,
		},
		{ activeHeld },
	);
	if (!started) {
		return;
	}
	suspendScrollSnap(viewport);
	const { thumb } = axisElements(store, orientation);
	if (thumb) {
		changePointerCapture(thumb, event.pointerId, "setPointerCapture");
	}
}

/** The drag of the event's pointer ends: snapping comes back and the thumb lets the pointer go. */
export function endThumbDrag(store: Store, event: PointerEvent): void {
	const drag = store.endDrag(event.pointerId);
	if (!drag) {
		return;
	}
	restoreScrollSnap(partElement(store, "viewport"));
	const { thumb } = axisElements(store, drag.orientation);
	// `pointercancel` releases capture implicitly; releasing one no longer held would throw.
	if (thumb?.hasPointerCapture(event.pointerId)) {
		thumb.releasePointerCapture(event.pointerId);
	}
}

/**
 * The pointer of a drag moved: the viewport scrolls by the distance from where the drag started.
 * A move without the primary button held is a release that went missing (capture dropped while
 * the scrollbar hid mid-drag): it ends the drag, so a hover doesn't keep scrolling.
 */
export function moveThumbDrag(store: Store, event: PointerEvent): void {
	const drag = store.dragOf(event.pointerId);
	if (!drag) {
		return;
	}
	if (event.buttons % 2 === 0) {
		endThumbDrag(store, event);
		return;
	}
	const viewport = partElement(store, "viewport");
	const track = measureTrack(store, drag.orientation);
	if (!viewport || !track) {
		return;
	}
	const vertical = drag.orientation === "vertical";
	const next = getThumbDragScroll(
		track,
		vertical ? drag.startScrollTop : drag.startScrollLeft,
		vertical ? event.clientY - drag.startY : event.clientX - drag.startX,
	);
	if (vertical) {
		viewport.scrollTop = next;
	} else {
		viewport.scrollLeft = next;
	}
	event.preventDefault();
	store.dragged(drag.orientation);
}

/**
 * A primary press on the track, outside the thumb: the viewport jumps to center the thumb on the
 * pointer, then the press drags the thumb. A press on the thumb drags it from where it is.
 */
export function pressThumbTrack(
	store: Store,
	event: PointerEvent,
	orientation: Orientation,
	rtl: boolean,
): void {
	if (event.button !== 0) {
		return;
	}
	const { scrollbar, thumb } = axisElements(store, orientation);
	// Also across a shadow boundary.
	if (thumb && contains(thumb, getTargetElement(event))) {
		return;
	}
	const viewport = partElement(store, "viewport");
	const track = measureTrack(store, orientation);
	if (!viewport || !scrollbar || !track) {
		return;
	}
	const vertical = orientation === "vertical";
	const rect = scrollbar.getBoundingClientRect();
	const next = getTrackPressScroll(
		track,
		vertical ? event.clientY - rect.top : event.clientX - rect.left,
		!vertical && rtl,
	);
	if (next === null) {
		return;
	}
	// Before the jump: with snapping on, it would land on a snap point and the thumb would stay
	// offset from the pointer for the whole drag.
	suspendScrollSnap(viewport);
	if (vertical) {
		viewport.scrollTop = next;
	} else {
		viewport.scrollLeft = next;
	}
	store.scrolled({ x: viewport.scrollLeft, y: viewport.scrollTop });
	startThumbDrag(store, event, orientation);
}

/**
 * A wheel over a scrollbar scrolls the viewport along the scrollbar's axis and is consumed. At an
 * edge, with nothing to scroll, or with Control held (the page zooms), it chains to the page.
 */
export function wheelThumbTrack(
	store: Store,
	event: WheelEvent,
	orientation: Orientation,
	rtl: boolean,
): void {
	const viewport = partElement(store, "viewport");
	if (!viewport || event.ctrlKey) {
		return;
	}
	const horizontal = orientation === "horizontal";
	const maxScroll = horizontal
		? viewport.scrollWidth - viewport.clientWidth
		: viewport.scrollHeight - viewport.clientHeight;
	const next = getWheelScroll(
		horizontal ? viewport.scrollLeft : viewport.scrollTop,
		horizontal ? event.deltaX : event.deltaY,
		maxScroll,
		horizontal && rtl,
	);
	if (next === null) {
		return;
	}
	event.preventDefault();
	if (horizontal) {
		viewport.scrollLeft = next;
	} else {
		viewport.scrollTop = next;
	}
	store.scrolled({ x: viewport.scrollLeft, y: viewport.scrollTop });
}
