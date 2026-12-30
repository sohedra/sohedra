import type { ParsedKey } from "@opentui/core";
import type { PressKey } from "@sohedra/primitives-core/foundation/press";

/** The keys that press a button, by the name OpenTUI's parser gives them. */
const KEY_MAP: ReadonlyMap<string, PressKey> = new Map([
	["return", "enter"],
	["kpenter", "enter"],
	["linefeed", "enter"],
	["space", "space"],
]);

/** The press key `key` is, or `null` for a key that presses no button. */
export function readPressKey(key: Pick<ParsedKey, "name">): PressKey | null {
	return KEY_MAP.get(key.name) ?? null;
}
