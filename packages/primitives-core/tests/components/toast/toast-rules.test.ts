// Toast's pure decisions: each toast's place in the stack, the limit, a promise toast's phases,
// where focus goes when a toast closes, and the directions a toast swipes away in.
import { describe, expect, it } from "vitest";

import {
	applyLimited,
	createToastMetadata,
	findFocusSuccessor,
	resolvePromiseOptions,
	toastStackIndex,
	toastSwipeDirections,
} from "../../../src/components/toast/toast-rules.js";
import type { StoredToast } from "../../../src/components/toast/toast-types.js";

function toast(id: string, overrides: Partial<StoredToast> = {}): StoredToast {
	return { id, updateKey: 0, ...overrides };
}

describe("createToastMetadata", () => {
	it("counts visible indexes past ending toasts and sums the heights in front", () => {
		const metadata = createToastMetadata([
			toast("a", { height: 10 }),
			toast("b", { height: 20, transitionStatus: "ending" }),
			toast("c", { height: 30 }),
		]);
		expect(metadata.get("a")).toMatchObject({ listIndex: 0, visibleIndex: 0, offsetY: 0 });
		expect(metadata.get("b")).toMatchObject({ listIndex: 1, visibleIndex: -1, offsetY: 10 });
		expect(metadata.get("c")).toMatchObject({ listIndex: 2, visibleIndex: 1, offsetY: 30 });
	});
});

describe("applyLimited", () => {
	it("limits the toasts past the limit, skips ending ones and keeps unchanged objects", () => {
		const a = toast("a", { limited: false });
		const ending = toast("b", { transitionStatus: "ending" });
		const c = toast("c");
		const result = applyLimited([a, ending, c], 1);
		expect(result[0]).toBe(a);
		expect(result[1]).toBe(ending);
		expect(result[2]).toEqual({ ...c, limited: true });
	});
});

describe("resolvePromiseOptions", () => {
	it("reads a string as the description and calls a function with the result", () => {
		expect(resolvePromiseOptions("done")).toEqual({ description: "done" });
		expect(resolvePromiseOptions({ title: "t" })).toEqual({ title: "t" });
		expect(resolvePromiseOptions((value: number) => `got ${value}`, 2)).toEqual({
			description: "got 2",
		});
		expect(resolvePromiseOptions((value: number) => ({ title: `${value}` }), 3)).toEqual({
			title: "3",
		});
	});
});

describe("findFocusSuccessor", () => {
	/** A toast with an element, named after it, as the matchers compare elements by value. */
	function mounted(id: string, overrides: Partial<StoredToast> = {}): StoredToast {
		return toast(id, { ref: { current: { name: id } }, ...overrides });
	}

	it("takes the next toast's element not ending, else the previous one's, else none", () => {
		const list = [mounted("a"), mounted("b"), mounted("c", { transitionStatus: "ending" })];
		expect(findFocusSuccessor(list, 0, list)).toEqual({ name: "b" });
		expect(findFocusSuccessor(list, 1, list)).toEqual({ name: "a" });
		expect(findFocusSuccessor([mounted("a")], 0, [])).toBe(null);
	});

	it("skips a toast with no element yet, and one the list before the close limited", () => {
		const list = [mounted("a"), mounted("b"), toast("c"), mounted("d")];
		const before = [mounted("a"), mounted("b"), mounted("d", { limited: true })];
		expect(findFocusSuccessor(list, 1, before)).toEqual({ name: "a" });
		expect(findFocusSuccessor(list, 1, list)).toEqual({ name: "d" });
	});
});

describe("toastStackIndex", () => {
	it("is the visible index, the overall index while ending, and -1 for an unknown toast", () => {
		const metadata = createToastMetadata([toast("a", { transitionStatus: "ending" }), toast("b")]);
		expect(toastStackIndex(metadata.get("a"))).toBe(0);
		expect(toastStackIndex(metadata.get("b"))).toBe(0);
		expect(toastStackIndex(undefined)).toBe(-1);
	});
});

describe("toastSwipeDirections", () => {
	it("lists the given directions, and none for an anchored toast", () => {
		expect(toastSwipeDirections(undefined, "up")).toEqual(["up"]);
		expect(toastSwipeDirections({}, ["down", "left"])).toEqual(["down", "left"]);
		expect(toastSwipeDirections({ anchor: null }, ["down"])).toEqual([]);
	});
});
