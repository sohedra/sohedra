// Tab in the terminal: OpenTUI has no Tab order, so the platform keeps one over the whole app, in
// tree order. An element keeps the key by preventing its default, or by stopping it where OpenTUI is
// still to act on it.
import type { CliRenderer, KeyEvent, Renderable } from "@opentui/core";
import { elementOf } from "@sohedra/svelte-opentui";

/** What says that a focusable element is no tab stop now, as an item of a roving group is. */
const skipped = new WeakMap<Renderable, () => boolean>();

/** Leaves `renderable` out of the Tab order while `isSkipped` says so, until the returned stop. */
export function skipInTabOrder(renderable: Renderable, isSkipped: () => boolean): () => void {
	skipped.set(renderable, isSkipped);
	return () => {
		skipped.delete(renderable);
	};
}

/** The elements inside `container` that Tab stops at, in tree order. */
function tabStops(container: Renderable): Renderable[] {
	return container.getChildren().flatMap((child) => {
		if (!child.visible) return [];
		const inside = tabStops(child as Renderable);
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

/** Moves focus to the next tab stop, or the one before with Shift, around the ends of the app. */
function moveFocus(renderer: CliRenderer, backwards: boolean): void {
	const stops = tabStops(renderer.root);
	const focused = renderer.currentFocusedRenderable;
	const at = focused ? stops.indexOf(focused as Renderable) : -1;
	if (at === -1 && backwards) {
		stops.at(-1)?.focus();
		return;
	}
	stops[(at + (backwards ? -1 : 1) + stops.length) % stops.length]?.focus();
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
		if (takesTab(renderer.currentFocusedRenderable as Renderable | null)) return;
		moveFocus(renderer, key.shift);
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
