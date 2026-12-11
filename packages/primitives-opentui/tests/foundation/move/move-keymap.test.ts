// The terminal's key map, fed what a terminal sends through OpenTUI's parser: the keys that make a
// move, the modifiers held with them, and the keys that make none.
import { parseKeypress } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { readMove } from "../../../src/index.js";

/** The move the key map reads from the raw input `sequence`. */
function read(sequence: string) {
	const key = parseKeypress(sequence);
	if (key === null) throw new Error(`OpenTUI parsed no key from ${JSON.stringify(sequence)}`);
	return readMove(key);
}

const NONE = { shiftKey: false, ctrlKey: false, altKey: false, metaKey: false };

describe("readMove", () => {
	it.each([
		["\x1b[A", "up"],
		["\x1bOA", "up"],
		["\x1b[B", "down"],
		["\x1b[C", "right"],
		["\x1b[D", "left"],
		["\x1b[H", "first"],
		["\x1b[1~", "first"],
		["\x1b[F", "last"],
		["\x1b[4~", "last"],
		["\x1b[5~", "pageUp"],
		["\x1b[6~", "pageDown"],
	])("reads %j as %s", (sequence, move) => {
		expect(read(sequence)).toEqual({ move, ...NONE });
	});

	it.each([
		["\x1b[1;2A", { shiftKey: true }],
		["\x1b[1;5C", { ctrlKey: true }],
		["\x1b[1;3D", { altKey: true }],
		["\x1b\x1b[D", { altKey: true }],
		["\x1b[1;9D", { metaKey: true }],
		["\x1b[5;5~", { ctrlKey: true }],
	])("reads the modifiers held with %j", (sequence, held) => {
		expect(read(sequence)).toMatchObject({ ...NONE, ...held });
	});

	it.each(["a", " ", "\r", "\t", "\x1b", "\x1b[3~"])("makes no move from %j", (sequence) => {
		expect(read(sequence)).toBeNull();
	});
});
