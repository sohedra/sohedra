// CheckboxGroup's rules as facts in and an outcome out: how two values compare, when the parent
// checkbox's cycle starts again, and what a press on the parent checkbox selects at each step of
// its cycle, with disabled children kept as they are.
import { describe, expect, it } from "vitest";

import {
	type CheckboxGroupLastChange,
	parentCycleRestarts,
	parentPress,
	sameItems,
	sameValues,
} from "../../../src/components/checkbox-group/index.js";

const ALL = ["a", "b", "c"];
const none = () => false;

/** A change that landed as it was proposed. */
function landed(proposed: string[], mixed: string[], from?: string[]): CheckboxGroupLastChange {
	return { proposed, mixed, from, stored: proposed };
}

describe("sameItems", () => {
	it("compares item by item, in order, a value that isn't an array as empty", () => {
		expect(sameItems(["a"], ["a"])).toBe(true);
		expect(sameItems(["a", "b"], ["b", "a"])).toBe(false);
		expect(sameItems(["a"], ["a", "b"])).toBe(false);
		expect(sameItems([], null)).toBe(true);
		expect(sameItems(undefined, ["a"])).toBe(false);
	});
});

describe("sameValues", () => {
	it.each([
		{ a: ["a", "b"], b: ["b", "a"], same: true },
		{ a: [], b: [], same: true },
		{ a: ["a"], b: ["a", "b"], same: false },
		{ a: ["a", "c"], b: ["a", "b"], same: false },
	])("answers $same for $a and $b", ({ a, b, same }) => {
		expect(sameValues(a, b)).toBe(same);
	});
});

describe("parentCycleRestarts", () => {
	const change: CheckboxGroupLastChange = {
		proposed: ["a", "b"],
		mixed: ["a"],
		from: ["a"],
		stored: ["a"],
	};

	it.each([
		{ name: "before any change", value: ["a"], last: null, forced: false, restarts: true },
		{ name: "on the stored value", value: ["a"], last: change, forced: false, restarts: false },
		{ name: "on the proposal", value: ["b", "a"], last: change, forced: false, restarts: false },
		{ name: "on another value", value: ["c"], last: change, forced: false, restarts: true },
		{ name: "while forced mixed", value: ["a"], last: change, forced: true, restarts: true },
	])("answers $restarts $name", ({ value, last, forced, restarts }) => {
		expect(parentCycleRestarts(value, last, forced)).toBe(restarts);
	});
});

describe("parentPress", () => {
	it("toggles between all and none while there is no mixed selection", () => {
		expect(parentPress(ALL, [], null, none)).toEqual({ value: ALL, mixed: [] });
		expect(parentPress(ALL, ALL, landed(ALL, []), none).value).toEqual([]);
		expect(parentPress(ALL, [], landed([], [], ALL), none).value).toEqual(ALL);
	});

	it("cycles a mixed selection through all, none and back to it, in its own order", () => {
		const selection = ["c", "a"];
		const first = parentPress(ALL, selection, null, none);
		expect(first).toEqual({ value: ALL, mixed: selection });
		const second = parentPress(ALL, ALL, landed(ALL, selection, selection), none);
		expect(second.value).toEqual([]);
		const third = parentPress(ALL, [], landed([], selection, ALL), none);
		expect(third.value).toEqual(["c", "a"]);
		expect(third.value).not.toBe(selection);
	});

	it("proposes a parent change again when the app kept the value it changed from", () => {
		expect(parentPress(ALL, ["a"], { ...landed(ALL, ["a"], ["a"]), stored: ["a"] }, none)).toEqual({
			value: ALL,
			mixed: ["a"],
		});
	});

	it("leaves a disabled child as it is: out of all when unchecked, in none when checked", () => {
		const isDisabled = (value: string) => value === "a";
		expect(parentPress(ALL, [], null, isDisabled).value).toEqual(["b", "c"]);
		expect(parentPress(ALL, ["a", "b", "c"], landed(ALL, []), isDisabled).value).toEqual(["a"]);
	});
});
