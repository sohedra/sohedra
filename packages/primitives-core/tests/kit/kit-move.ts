// A move as a platform's key map hands it to core, with no modifier held unless given.
import type { Move, MoveInput } from "../../src/foundation/move/index.js";

/** `move` with `modifiers` held. */
export function moveInput(move: Move, modifiers: Partial<MoveInput> = {}): MoveInput {
	return { move, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...modifiers };
}
