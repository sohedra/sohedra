// Tab in the terminal: OpenTUI has no Tab order, so the platform keeps one over the whole app, in
// tree order. An element keeps the key by preventing its default, or by stopping it where OpenTUI is
// still to act on it.
import type { CliRenderer, KeyEvent, Renderable } from "@opentui/core";
import { nextTabStop } from "@sohedra/primitives-core/foundation/kernel";
import { elementOf } from "@sohedra/svelte-opentui";

import { showInScrollBoxes } from "./kernel-layout.js";
import type { PopupTabView } from "./kernel-types.js";

/** What says that a focusable element is no tab stop now, as an item of a roving group is. */
const skipped = new WeakMap<Renderable, () => boolean>();

/** Leaves `renderable` out of the Tab order while `isSkipped` says so, until the returned stop. */
export function skipInTabOrder(renderable: Renderable, isSkipped: () => boolean): () => void {
	skipped.set(renderable, isSkipped);
	return () => {
		skipped.delete(renderable);
	};
}

/** The mounted popups Tab knows of. */
const popups = new WeakMap<CliRenderer, PopupTabView[]>();
const popupsOf = (renderer: CliRenderer) => popups.get(renderer) ?? [];

/** Gives a mounted popup its own place in the Tab order, until the returned stop. */
export function addPopupTab(renderer: CliRenderer, popup: PopupTabView): () => void {
	popups.set(renderer, [...popupsOf(renderer), popup]);
	return () => {
		popups.set(
			renderer,
			popupsOf(renderer).filter((other) => other !== popup),
		);
	};
}

/** The popup on top of the open ones that `matches`: one nested in another lies above it. */
function topPopup(
	renderer: CliRenderer,
	matches: (popup: PopupTabView) => boolean,
): PopupTabView | undefined {
	const found = popupsOf(renderer).filter((popup) => popup.isOpen() && matches(popup));
	return found.findLast((popup) => !found.some((other) => other.isNestedIn(popup.container)));
}

/** The elements inside `container` that Tab stops at, in tree order, but for those inside `left`. */
export function tabStops(
	container: Renderable,
	left: ReadonlySet<Renderable> = new Set(),
): Renderable[] {
	return container.getChildren().flatMap((child) => {
		if (!child.visible || left.has(child as Renderable)) return [];
		const inside = tabStops(child as Renderable, left);
		const isStop = child.focusable && !skipped.get(child as Renderable)?.();
		return isStop ? [child as Renderable, ...inside] : inside;
	});
}

/**
 * Whether `focused` types Tab itself: a terminal in the app, or an editor whose `traits` capture it.
 * OpenTUI doesn't mark a key such an element used.
 */
function takesTab(focused: Renderable | null): boolean {
	if (focused === null) return false;
	if (elementOf(focused)?.tag === "embedded-terminal") return true;
	// Boundary: only OpenTUI's editors have traits.
	const { traits } = focused as { traits?: { capture?: readonly string[] } };
	return traits?.capture?.includes("tab") ?? false;
}

/** Whether `renderable` is `container` or inside it. */
function isWithin(container: Renderable, renderable: Renderable | null): boolean {
	for (let at = renderable; at; at = at.parent as Renderable | null) {
		if (at === container) return true;
	}
	return false;
}

/** Focuses `stop`, and shows it in each scrollbox around it, as a browser does. */
function focusStop(stop: Renderable | null | undefined): void {
	if (!stop) return;
	stop.focus();
	showInScrollBoxes(stop);
}

/**
 * Where `from` is among `stops`. One that is no stop itself, as a disabled trigger is, counts as right
 * before the stop Tab goes to from its place in the app.
 */
function placeAmong(stops: Renderable[], from: Renderable | null, backwards: boolean): number {
	const element = elementOf(from);
	const index = from ? stops.indexOf(from) : -1;
	if (index !== -1 || !element) return index;
	const after = stops.findIndex((stop) => {
		const other = elementOf(stop);
		return other !== null && element.compareOrder(other) < 0;
	});
	const place = after === -1 ? stops.length : after;
	return backwards ? place : place - 1;
}

/**
 * Moves focus from `from` to the next tab stop, or the one before. A popup that traps focus keeps it;
 * any other popup comes right after its trigger, wherever it is drawn.
 */
function moveFocus(renderer: CliRenderer, from: Renderable | null, backwards: boolean): void {
	const around = topPopup(renderer, (popup) => popup.traps() || isWithin(popup.container, from));
	const trigger = around?.traps() === false ? around.trigger() : null;
	// Without a trigger, a popup has only its place in the app.
	const popup = around && (around.traps() || trigger) ? around : undefined;
	const wraps = !popup || popup.traps();
	const elsewhere = new Set(
		popupsOf(renderer)
			.filter((other) => other !== around && (!other.isOpen() || other.trigger() !== null))
			.map((other) => other.container),
	);
	const stops = tabStops(popup?.container ?? renderer.root, elsewhere);
	const index = placeAmong(stops, from, backwards);
	const next = nextTabStop({ count: stops.length, index, backwards, wraps });
	if (next !== null) {
		focusStop(stops[next]);
	} else if (backwards) {
		focusStop(trigger);
	} else if (trigger) {
		moveFocus(renderer, trigger, false);
	}
}

/** Tab on the trigger of an open popup goes into it. Returns whether there was a stop in one. */
function enterPopup(renderer: CliRenderer, focused: Renderable | null): boolean {
	const popup = topPopup(
		renderer,
		(each) => focused !== null && !each.traps() && each.trigger() === focused,
	);
	const [first] = popup ? tabStops(popup.container) : [];
	focusStop(first);
	return first !== undefined;
}

/**
 * Has Tab and Shift+Tab move focus through `renderer`'s app. OpenTUI gives a key to the app's
 * listeners before the focused element, which may keep it, so the move waits until that element has
 * had it: until the next key, which must reach the new element, or the end of the task.
 */
export function moveFocusOnTab(renderer: CliRenderer): void {
	let waiting: KeyEvent | null = null;

	function settle() {
		const key = waiting;
		waiting = null;
		if (!key || key.defaultPrevented || key.propagationStopped) return;
		const focused = renderer.currentFocusedRenderable as Renderable | null;
		if (takesTab(focused)) return;
		if (key.shift || !enterPopup(renderer, focused)) {
			moveFocus(renderer, focused, key.shift);
		}
	}

	// What is pasted right after Tab is for the element it moves to.
	renderer.keyInput.prependListener("paste", settle);
	renderer.keyInput.prependListener("keypress", (key: KeyEvent) => {
		settle();
		if (key.name !== "tab" || key.ctrl || key.meta || key.option) return;
		waiting = key;
		queueMicrotask(settle);
	});
}
