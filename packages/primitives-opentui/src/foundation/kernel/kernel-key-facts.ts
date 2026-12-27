import type { KeyEvent, MouseEvent } from "@opentui/core";
import type { KeyFacts } from "@sohedra/primitives-core/foundation/kernel";

/** The W3C names of the keys OpenTUI's parser names in its own way. */
const KEY_NAMES: ReadonlyMap<string, string> = new Map([
	["left", "ArrowLeft"],
	["right", "ArrowRight"],
	["up", "ArrowUp"],
	["down", "ArrowDown"],
	["home", "Home"],
	["end", "End"],
	["pageup", "PageUp"],
	["pagedown", "PageDown"],
	["backspace", "Backspace"],
	["delete", "Delete"],
	["return", "Enter"],
	["kpenter", "Enter"],
	["linefeed", "Enter"],
	["tab", "Tab"],
	["escape", "Escape"],
]);

/** The character `key` types, or `null` for a key that types none. */
export function typedCharacter(key: KeyEvent): string | null {
	if (key.ctrl || key.meta || key.option || key.super) return null;
	const [character, ...others] = key.sequence;
	if (character === undefined || others.length > 0 || character < " " || character === "\u007f") {
		return null;
	}
	return character;
}

/** A key OpenTUI parsed, as core reads one. */
export function keyFactsOf(key: KeyEvent): KeyFacts {
	return {
		key: KEY_NAMES.get(key.name) ?? typedCharacter(key) ?? key.name,
		shiftKey: key.shift,
		ctrlKey: key.ctrl,
		altKey: key.option || key.meta,
		metaKey: key.super ?? false,
		composing: false,
	};
}

/** The keys held with a mouse event that change how far a press steps. */
export function modifiersOf({ modifiers }: MouseEvent): { altKey: boolean; shiftKey: boolean } {
	return { altKey: modifiers.alt, shiftKey: modifiers.shift };
}
