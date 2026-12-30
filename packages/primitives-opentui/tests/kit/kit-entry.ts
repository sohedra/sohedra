import type { InputRenderable } from "@opentui/core";
import type { MouseButton } from "@opentui/core/testing";
import type { Component } from "svelte";

import { drawScreen, type HeldKeys, type ScreenOptions } from "./kit-screen.svelte.js";

/** A place in a box, and the keys held there. */
export interface MouseAt {
	dx?: number;
	dy?: number;
	held?: HeldKeys;
	button?: MouseButton;
}

/**
 * Draws `component`, an app with a control that a user sets a value with, as `drawScreen` does. It says the
 * state of its field in `field says` and logs what it is told.
 */
export async function drawEntry<
	Props extends { log?: string[] },
	Exports extends Record<string, unknown>,
>(
	component: Component<Props, Exports, string>,
	given: NoInfer<Props>,
	options: ScreenOptions = { width: 50, height: 20 },
) {
	const screen = await drawScreen(component, given, options);
	const { act, boxOf, keys, mouse, log, linesOf, find } = screen;
	const at = (id: string, { dx = 0, dy = 0 }: MouseAt) => {
		const [x, y] = boxOf(id);
		return [x + dx, y + dy] as const;
	};
	const optionsOf = ({ held: { shift, ctrl, meta: alt } = {} }: MouseAt) => ({
		modifiers: { shift, ctrl, alt },
	});
	return {
		...screen,
		/** What the app was told since the last call. */
		told: () => log.splice(0),
		/** The words the field shows of its state. */
		says: () => (linesOf("field says") ?? []).join(" ").split(" "),
		paste: (text: string) => act(() => keys.pasteBracketedText(text)),
		/** How many characters are before the caret in the text field `id`. */
		caretIn: (id: string) => (find(id) as InputRenderable).cursorOffset,
		selectAllIn: (id: string) => act(() => void (find(id) as InputRenderable).selectAll()),
		/** A mouse button goes down in `id`'s box, and stays down. */
		hold: (id: string, place: MouseAt = {}) =>
			act(() => mouse.pressDown(...at(id, place), place.button, optionsOf(place))),
		/** The mouse goes to a cell counted from `id`'s box. */
		moveTo: (id: string, place: MouseAt = {}) =>
			act(() => mouse.moveTo(...at(id, place), optionsOf(place))),
		letGo: (id: string, place: MouseAt = {}) =>
			act(() => mouse.release(...at(id, place), place.button, optionsOf(place))),
		wheel: (id: string, turn: "up" | "down" | "left" | "right", place: MouseAt = {}) =>
			act(() => mouse.scroll(...at(id, place), turn, optionsOf(place))),
	};
}
