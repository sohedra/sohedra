// The terminal's press keys, fed what a terminal sends through OpenTUI's parser: Enter and Space
// press a button, other keys press none.
import { parseKeypress } from "@opentui/core";
import { describe, expect, it } from "vitest";

import { readPressKey } from "../../../src/foundation/press/index.js";

function pressKeyOf(sequence: string) {
	const key = parseKeypress(sequence);
	if (key === null) throw new Error(`OpenTUI parsed no key from ${JSON.stringify(sequence)}`);
	return readPressKey(key);
}

describe("readPressKey", () => {
	it.each([
		["\r", "enter"],
		[" ", "space"],
	])("reads %j as %s", (sequence, pressKey) => {
		expect(pressKeyOf(sequence)).toBe(pressKey);
	});

	it.each(["a", "\t", "\x1b", "\x1b[A"])("reads no press key from %j", (sequence) => {
		expect(pressKeyOf(sequence)).toBeNull();
	});
});
