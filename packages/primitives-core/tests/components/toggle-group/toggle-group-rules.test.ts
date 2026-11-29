// The group's next value as facts in and an outcome out: one pressed toggle at a time, or several.
import { describe, expect, it } from "vitest";

import { getNextGroupValue } from "../../../src/components/toggle-group/toggle-group-rules.js";

describe("getNextGroupValue", () => {
	it.each([
		{ value: ["one"], toggle: "two", pressed: true, multiple: false, next: ["two"] },
		{ value: ["two"], toggle: "two", pressed: false, multiple: false, next: [] },
		{ value: ["one"], toggle: "two", pressed: true, multiple: true, next: ["one", "two"] },
		{ value: ["one", "two"], toggle: "one", pressed: false, multiple: true, next: ["two"] },
	])(
		"$toggle pressed $pressed in $value gives $next (multiple: $multiple)",
		({ value, toggle, pressed, multiple, next }) => {
			expect(getNextGroupValue(value, toggle, pressed, multiple)).toEqual(next);
		},
	);

	it("returns a new array, leaving the group's value as it was", () => {
		const value = ["one"];
		const next = getNextGroupValue(value, "two", true, true);
		expect(next).not.toBe(value);
		expect(value).toEqual(["one"]);
	});
});
