import type { LynxKeyEvent } from "@sohedra/lynx/elements";
import type { Move, MoveInput } from "@sohedra/primitives-core/foundation/move";

/** The keys that make a move, by their W3C `key` value, which Lynx's key events carry. */
const KEY_MAP: ReadonlyMap<string, Move> = new Map([
	["ArrowLeft", "left"],
	["ArrowRight", "right"],
	["ArrowUp", "up"],
	["ArrowDown", "down"],
	["Home", "first"],
	["End", "last"],
	["PageUp", "pageUp"],
	["PageDown", "pageDown"],
]);

/** The move `event`'s key makes, with the modifiers held, or `null` for a key that makes none. */
export function readMove(event: LynxKeyEvent): MoveInput | null {
	const move = KEY_MAP.get(event.key);
	if (move === undefined) {
		return null;
	}
	return {
		move,
		shiftKey: event.shiftKey,
		ctrlKey: event.ctrlKey,
		altKey: event.altKey,
		metaKey: event.metaKey,
	};
}
