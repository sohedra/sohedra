import type { KeyEvent } from "@opentui/core";
import type { OTPKeyFacts } from "@sohedra/primitives-core/otp-field";

/** The keys a slot acts on, by the name OpenTUI's parser gives them. */
const KEY_NAMES: ReadonlyMap<string, string> = new Map([
	["left", "ArrowLeft"],
	["right", "ArrowRight"],
	["up", "ArrowUp"],
	["down", "ArrowDown"],
	["home", "Home"],
	["end", "End"],
	["backspace", "Backspace"],
	["delete", "Delete"],
]);

/** A key OpenTUI parsed, as a slot's key rules read one. */
export function otpKeyOf(key: KeyEvent): Omit<OTPKeyFacts, "fullSelection"> {
	return {
		key: KEY_NAMES.get(key.name) ?? key.sequence,
		ctrlKey: key.ctrl,
		metaKey: key.super ?? false,
		altKey: key.option || key.meta,
	};
}

/** The character `key` types, or `null` for a key that types none. */
export function typedCharacter(key: KeyEvent): string | null {
	if (key.ctrl || key.meta || key.option || key.super) return null;
	const [character, ...others] = key.sequence;
	if (character === undefined || others.length > 0 || character < " " || character === "\u007f") {
		return null;
	}
	return character;
}
