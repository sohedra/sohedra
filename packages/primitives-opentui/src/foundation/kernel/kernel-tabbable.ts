// Tab in the terminal: OpenTUI has no Tab order, so the platform keeps one over the whole app, in
// tree order. An element keeps the key by preventing its default, or by stopping it where OpenTUI is
// still to act on it.
import type { CliRenderer, KeyEvent, Renderable } from "@opentui/core";
import { nextTabStop } from "@sohedra/primitives-core/foundation/kernel";
import { elementOf } from "@sohedra/svelte-opentui";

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

/** The open popups Tab knows of, the last opened last. */
const popups = new WeakMap<CliRenderer, PopupTabView[]>();

/** Gives an open popup its own place in the Tab order, until the returned stop. */
export function addPopupTab(renderer: CliRenderer, popup: PopupTabView): () => void {
	popups.set(renderer, [...popupsOf(renderer), popup]);
	return () => {
		popups.set(
			renderer,
			popupsOf(renderer).filter((other) => other !== popup),
		);
	};
}

const popupsOf = (renderer: CliRenderer) => popups.get(renderer) ?? [];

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

/**
 * Moves focus from `from` to the next tab stop, or the one before. A popup that traps focus keeps it;
 * any other popup comes right after its trigger, wherever it is drawn.
 */
function moveFocus(renderer: CliRenderer, from: Renderable | null, backwards: boolean): void {
	const open = popupsOf(renderer);
	const around = open.findLast((popup) => popup.traps() || isWithin(popup.container, from));
	const wraps = !around || around.traps();
	// A popup with a trigger is reached from there, not where its layer is in the app.
	const elsewhere = new Set(
		open.filter((popup) => popup !== around && popup.trigger()).map((popup) => popup.container),
	);
	const stops = tabStops(around?.container ?? renderer.root, elsewhere);
	const index = from ? stops.indexOf(from) : -1;
	const next = nextTabStop({ count: stops.length, index, backwards, wraps });
	if (next !== null) {
		stops[next]?.focus();
		return;
	}
	const trigger = wraps ? null : (around?.trigger() ?? null);
	if (backwards) trigger?.focus();
	else if (trigger) moveFocus(renderer, trigger, false);
}

/** Tab on the trigger of an open popup goes into it. Returns whether there was a stop in one. */
function enterPopup(renderer: CliRenderer, focused: Renderable | null): boolean {
	const popup = popupsOf(renderer).findLast(
		(popup) => focused !== null && !popup.traps() && popup.trigger() === focused,
	);
	const [first] = popup ? tabStops(popup.container) : [];
	first?.focus();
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
		if (key.shift || !enterPopup(renderer, focused)) moveFocus(renderer, focused, key.shift);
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
