import type { Move, MoveInput } from "@sohedra/primitives-core/foundation/move";

import type { KeyPress } from "./move-types.js";

/** The keys that make a move, by the name OpenTUI's parser gives them. */
const KEY_MAP: ReadonlyMap<string, Move> = new Map([
	["left", "left"],
	["right", "right"],
	["up", "up"],
	["down", "down"],
	["home", "first"],
	["end", "last"],
	["pageup", "pageUp"],
	["pagedown", "pageDown"],
]);

/**
 * The move `key` makes, with the modifiers held, or `null` for a key that makes none. Alt is
 * `option` (OpenTUI also sets `meta` for it); Meta is `super`, which only the kitty protocol reports.
 */
export function readMove(key: KeyPress): MoveInput | null {
	const move = KEY_MAP.get(key.name);
	if (move === undefined) {
		return null;
	}
	return {
		move,
		shiftKey: key.shift,
		ctrlKey: key.ctrl,
		altKey: key.option,
		metaKey: key.super ?? false,
	};
}
