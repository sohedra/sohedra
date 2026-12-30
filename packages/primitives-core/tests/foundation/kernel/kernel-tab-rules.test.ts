// Where Tab goes among a popup's stops: on, around the ends or past them.
import { describe, expect, it } from "vitest";

import { nextTabStop } from "../../../src/foundation/kernel/index.js";

describe("nextTabStop", () => {
	it.each([
		["the next one", 3, 0, false, false, 1],
		["the one before", 3, 2, true, false, 1],
		["the first, from none of them", 3, -1, false, false, 0],
		["the last, backwards from none of them, where they wrap", 3, -1, true, true, 2],
		["out, backwards from none of them", 3, -1, true, false, null],
		["out past the last", 3, 2, false, false, null],
		["out past the first", 3, 0, true, false, null],
		["around the last", 3, 2, false, true, 0],
		["around the first", 3, 0, true, true, 2],
		["the only one again", 1, 0, false, true, 0],
		["nowhere without a stop", 0, -1, false, true, null],
	])("goes to %s", (_where, count, index, backwards, wraps, expected) => {
		expect(nextTabStop({ count, index, backwards, wraps })).toBe(expected);
	});
});
