import type { LynxKeyEvent } from "@sohedra/lynx/elements";
import type { PressKey } from "@sohedra/primitives-core/foundation/press";

/** The keys that press a button, by their W3C `key` value, which Lynx's key events carry. */
const KEY_MAP: ReadonlyMap<string, PressKey> = new Map([
	["Enter", "enter"],
	[" ", "space"],
]);

/** The press key `event`'s key is, or `null` for a key that presses no button. */
export function readPressKey(event: Pick<LynxKeyEvent, "key">): PressKey | null {
	return KEY_MAP.get(event.key) ?? null;
}
