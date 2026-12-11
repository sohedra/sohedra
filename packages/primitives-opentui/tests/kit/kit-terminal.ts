// What a terminal sends, read as a move: raw input through OpenTUI's parser into the key map.
import { parseKeypress } from "@opentui/core";
import type { MoveInput } from "@sohedra/primitives-core/foundation/move";

import { readMove } from "../../src/index.js";

/** The move the key map reads from the raw input `sequence`; `null` for one that makes none. */
export function moveOf(sequence: string): MoveInput | null {
	const key = parseKeypress(sequence);
	if (key === null) throw new Error(`OpenTUI parsed no key from ${JSON.stringify(sequence)}`);
	return readMove(key);
}
