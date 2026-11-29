// CheckboxGroup's rules as facts in and an outcome out: how two values compare, whether the value
// changed since the parent's proposal, and what a press on the parent checkbox selects at each step
// of its cycle, with disabled children kept as they are.
import { describe, expect, it } from "vitest";

import {
	changedSinceProposal,
	parentPress,
	sameItems,
} from "../../../src/components/checkbox-group/index.js";

const ALL = ["a", "b", "c"];
const none = () => false;

describe("sameItems", () => {
	it("compares item by item, in order, a value that isn't an array as empty", () => {
		expect(sameItems(["a"], ["a"])).toBe(true);
		expect(sameItems(["a", "b"], ["b", "a"])).toBe(false);
		expect(sameItems(["a"], ["a", "b"])).toBe(false);
		expect(sameItems([], null)).toBe(true);
		expect(sameItems(undefined, ["a"])).toBe(false);
	});
});

describe("changedSinceProposal", () => {
	it.each([
		{ value: ["a", "b"], proposal: ["b", "a"], changed: false },
		{ value: [], proposal: [], changed: false },
		{ value: ["a"], proposal: ["a", "b"], changed: true },
		{ value: ["a", "c"], proposal: ["a", "b"], changed: true },
	])("answers $changed for $value after $proposal", ({ value, proposal, changed }) => {
		expect(changedSinceProposal(value, proposal)).toBe(changed);
	});
});

describe("parentPress", () => {
	it("toggles between all and none while the user's selection is all or none", () => {
		expect(parentPress(ALL, [], [], "mixed", none)).toEqual({ value: ALL, status: "mixed" });
		expect(parentPress(ALL, [], ALL, "mixed", none)).toEqual({ value: [], status: "mixed" });
		expect(parentPress(ALL, ALL, ALL, "on", none)).toEqual({ value: [], status: "on" });
	});

	it("cycles a partial selection through all, none and back to it", () => {
		const selection = ["a"];
		const first = parentPress(ALL, selection, selection, "mixed", none);
		expect(first).toEqual({ value: ALL, status: "on" });
		const second = parentPress(ALL, selection, first.value, first.status, none);
		expect(second).toEqual({ value: [], status: "off" });
		const third = parentPress(ALL, selection, second.value, second.status, none);
		expect(third).toEqual({ value: ["a"], status: "mixed" });
		expect(third.value).not.toBe(selection);
	});

	it("leaves an unchecked disabled child out of all, and a checked one in none", () => {
		const isDisabled = (value: string) => value === "a";
		expect(parentPress(ALL, [], [], "mixed", isDisabled)).toEqual({
			value: ["b", "c"],
			status: "mixed",
		});
		expect(parentPress(ALL, ["a", "b"], ["a", "b"], "on", isDisabled)).toEqual({
			value: ["a"],
			status: "off",
		});
	});
});
