// The collection's rules as a list in and an index out: which items a step skips, where a step
// lands, and which keys move along a list, open or close a nested one, or type a character.
import { describe, expect, it } from "vitest";

import {
	findNonDisabledIndex,
	getMaxIndex,
	getMinIndex,
	getNextIndex,
	isCharacterKey,
	isCrossAxisCloseKey,
	isCrossAxisOpenKey,
	isIndexDisabled,
	isIndexOutOfBounds,
	isMainAxisKey,
	isMainAxisToEndKey,
	isToEndKey,
	isVerticalKey,
	stepIndex,
} from "../../../src/foundation/collection/index.js";
import { keyInput, navigableList } from "../../kit/kit-list.js";

const items = navigableList([
	{ label: "a", hidden: true },
	{ label: "b" },
	{ label: "c", disabled: true },
	{ label: "d", nativelyDisabled: true, disabled: true },
	{ label: "e" },
]);

describe("findNonDisabledIndex", () => {
	it("skips hidden and disabled items without disabledIndices", () => {
		expect(getMinIndex(items)).toBe(1);
		expect(getMaxIndex(items)).toBe(4);
		expect(findNonDisabledIndex(items, 1, false)).toBe(4);
	});

	it("keeps aria-disabled items reachable with explicit disabledIndices, never native ones", () => {
		expect(findNonDisabledIndex(items, 1, false, [])).toBe(2);
		expect(findNonDisabledIndex(items, 2, false, [])).toBe(4);
		expect(findNonDisabledIndex(items, 1, false, [2])).toBe(4);
	});

	it("steps past the ends when no item is left", () => {
		expect(findNonDisabledIndex(items, 4, false)).toBe(5);
		expect(findNonDisabledIndex(items, 1, true)).toBe(-1);
	});
});

describe("isIndexDisabled", () => {
	it("takes disabledIndices as a predicate, and reads no facts for a slot without an item", () => {
		expect(isIndexDisabled(items, 1, (index) => index === 1)).toBe(true);
		expect(isIndexDisabled(items, 2, () => false)).toBe(false);
		expect(isIndexDisabled(items, 9)).toBe(false);
	});
});

describe("getNextIndex", () => {
	it("clamps a step to the navigable ends", () => {
		expect(getNextIndex(items, 1, false, undefined)).toBe(4);
		expect(getNextIndex(items, 4, false, undefined)).toBe(4);
		expect(getNextIndex(items, 1, true, undefined)).toBe(1);
		expect(getNextIndex(items, 4, true, [])).toBe(2);
	});

	it("lands nowhere in a list without a navigable item", () => {
		const none = navigableList([{ label: "a", disabled: true }]);
		expect(getNextIndex(none, -1, false, undefined)).toBe(-1);
		expect(isIndexOutOfBounds(1, 1)).toBe(true);
		expect(isIndexOutOfBounds(1, 0)).toBe(false);
	});
});

describe("stepIndex", () => {
	it("wraps when looping, and clamps otherwise", () => {
		expect(stepIndex(items, 4, { decrement: false, loop: true })).toBe(1);
		expect(stepIndex(items, 1, { decrement: true, loop: true })).toBe(4);
		expect(stepIndex(items, -1, { decrement: true, loop: true })).toBe(4);
		expect(stepIndex(items, 1, { decrement: false, loop: true })).toBe(4);
		expect(stepIndex(items, 4, { decrement: false })).toBe(4);
		expect(stepIndex(items, 1, { decrement: true })).toBe(1);
		const none = navigableList([{ label: "a", disabled: true }]);
		expect(stepIndex(none, -1, { decrement: false, loop: true })).toBe(-1);
	});

	it("steps off an end before wrapping with allowEscape, and enters from outside at the far end", () => {
		const escape = { loop: true, allowEscape: true };
		expect(stepIndex(items, 4, { decrement: false, ...escape })).toBe(-1);
		expect(stepIndex(items, 1, { decrement: true, ...escape })).toBe(-1);
		expect(stepIndex(items, -1, { decrement: true, ...escape })).toBe(4);
		expect(stepIndex(items, -1, { decrement: false, ...escape })).toBe(1);
		expect(stepIndex(items, 1, { decrement: false, ...escape })).toBe(4);
	});
});

describe("navigation keys", () => {
	it("classifies keys by orientation and direction", () => {
		expect(isMainAxisKey("ArrowDown", "vertical")).toBe(true);
		expect(isMainAxisKey("ArrowRight", "vertical")).toBe(false);
		expect(isMainAxisKey("ArrowRight", "horizontal")).toBe(true);
		expect(isMainAxisKey("ArrowUp", "horizontal")).toBe(false);
		expect(isMainAxisKey("ArrowLeft", "both")).toBe(true);
		expect(isMainAxisToEndKey("ArrowRight", "horizontal", false)).toBe(true);
		expect(isMainAxisToEndKey("ArrowLeft", "horizontal", true)).toBe(true);
		expect(isMainAxisToEndKey("ArrowDown", "horizontal", false)).toBe(false);
		expect(isMainAxisToEndKey("Enter", "horizontal", false)).toBe(true);
		expect(isCrossAxisOpenKey("ArrowRight", "vertical", false)).toBe(true);
		expect(isCrossAxisOpenKey("ArrowLeft", "vertical", true)).toBe(true);
		expect(isCrossAxisOpenKey("ArrowDown", "horizontal", false)).toBe(true);
		expect(isCrossAxisOpenKey("ArrowDown", "vertical", false)).toBe(false);
		expect(isCrossAxisCloseKey("ArrowLeft", "vertical", false)).toBe(true);
		expect(isCrossAxisCloseKey("ArrowRight", "vertical", true)).toBe(true);
		expect(isCrossAxisCloseKey("ArrowUp", "horizontal", false)).toBe(true);
		expect(isCrossAxisCloseKey("ArrowLeft", "both", false)).toBe(false);
		expect(isCrossAxisCloseKey("Escape", "both", false)).toBe(true);
	});

	it("moves along a vertical list with the up and down arrows", () => {
		expect(isVerticalKey("ArrowDown")).toBe(true);
		expect(isVerticalKey("ArrowUp")).toBe(true);
		expect(isVerticalKey("ArrowRight")).toBe(false);
	});

	it("moves toward the end with ArrowDown, and opens at the start with Enter and Space", () => {
		expect(isToEndKey("ArrowDown")).toBe(true);
		expect(isToEndKey("Enter")).toBe(true);
		expect(isToEndKey(" ")).toBe(true);
		expect(isToEndKey("")).toBe(true);
		expect(isToEndKey("ArrowUp")).toBe(false);
	});

	it("types a printable character only while no modifier is held", () => {
		expect(isCharacterKey(keyInput("a"))).toBe(true);
		expect(isCharacterKey(keyInput("a", { shiftKey: true }))).toBe(true);
		expect(isCharacterKey(keyInput("a", { ctrlKey: true }))).toBe(false);
		expect(isCharacterKey(keyInput("a", { metaKey: true }))).toBe(false);
		expect(isCharacterKey(keyInput("a", { altKey: true }))).toBe(false);
		expect(isCharacterKey(keyInput("Enter"))).toBe(false);
	});
});
