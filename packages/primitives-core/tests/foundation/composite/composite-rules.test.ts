// The roving tab stop's step as facts in and an outcome out: the arrows along both axes or one,
// wrapping or not, the ends, Left and Right in right-to-left text, the skipped items, the
// modifiers that stop it, and a text field keeping its caret's moves.
import { describe, expect, it } from "vitest";

import type { ItemFacts, NavigableList } from "../../../src/foundation/collection/index.js";
import {
	getRovingStep,
	getSkippedIndices,
	isRovingMove,
	type RovingStepOptions,
} from "../../../src/foundation/composite/index.js";
import type { Move } from "../../../src/foundation/move/index.js";
import { moveInput } from "../../kit/kit-move.js";

/** A list of `size` items, those at `disabled` disabled and those at `hidden` hidden. */
function list(
	size: number,
	options: { disabled?: number[]; hidden?: number[] } = {},
): NavigableList {
	return {
		size,
		facts: (index): ItemFacts => ({
			label: String(index),
			disabled: options.disabled?.includes(index) ?? false,
			hidden: options.hidden?.includes(index) ?? false,
			nativelyDisabled: false,
		}),
	};
}

const LTR: RovingStepOptions = { rtl: false, modifierKeys: [] };
const RTL: RovingStepOptions = { rtl: true, modifierKeys: [] };
const NO_FIELD = { textInput: null };

/** A field with "abcd", its caret at `caret`, whose own text runs right to left when `rtl`. */
function field(caret: number, rtl?: boolean | null) {
	return {
		textInput: {
			selectionStart: caret,
			selectionEnd: caret,
			length: 4,
			rtl,
		},
	};
}

describe("getRovingStep", () => {
	it("moves forward with Down and Right, and back with Up and Left", () => {
		const items = list(3);
		expect(getRovingStep(moveInput("down"), 0, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(moveInput("right"), 1, items, LTR, NO_FIELD)).toBe(2);
		expect(getRovingStep(moveInput("up"), 2, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(moveInput("left"), 1, items, LTR, NO_FIELD)).toBe(0);
	});

	it("wraps around the ends along both axes", () => {
		const items = list(3);
		expect(getRovingStep(moveInput("down"), 2, items, LTR, NO_FIELD)).toBe(0);
		expect(getRovingStep(moveInput("right"), 2, items, LTR, NO_FIELD)).toBe(0);
		expect(getRovingStep(moveInput("up"), 0, items, LTR, NO_FIELD)).toBe(2);
		expect(getRovingStep(moveInput("left"), 0, items, LTR, NO_FIELD)).toBe(2);
	});

	it("swaps Left and Right in right-to-left text", () => {
		const items = list(3);
		expect(getRovingStep(moveInput("left"), 0, items, RTL, NO_FIELD)).toBe(1);
		expect(getRovingStep(moveInput("right"), 0, items, RTL, NO_FIELD)).toBe(2);
		expect(getRovingStep(moveInput("down"), 0, items, RTL, NO_FIELD)).toBe(1);
	});

	it("skips disabled and hidden items, and wraps to the first and last that can be reached", () => {
		const items = list(5, { disabled: [0, 2], hidden: [4] });
		expect(getRovingStep(moveInput("down"), 1, items, LTR, NO_FIELD)).toBe(3);
		expect(getRovingStep(moveInput("down"), 3, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(moveInput("up"), 1, items, LTR, NO_FIELD)).toBe(3);
	});

	it("moves nothing for a first move it doesn't allow, a page, or a list with one item to reach", () => {
		expect(getRovingStep(moveInput("first"), 1, list(3), LTR, NO_FIELD)).toBeNull();
		expect(getRovingStep(moveInput("pageDown"), 1, list(3), LTR, NO_FIELD)).toBeNull();
		expect(
			getRovingStep(moveInput("down"), 0, list(2, { disabled: [1] }), LTR, NO_FIELD),
		).toBeNull();
	});

	it.each([
		["ctrlKey", { ctrlKey: true }],
		["altKey", { altKey: true }],
		["metaKey", { metaKey: true }],
		["shiftKey", { shiftKey: true }],
	] as const)("stops on %s unless it is allowed", (modifier, held) => {
		const items = list(3);
		expect(getRovingStep(moveInput("down", held), 0, items, LTR, NO_FIELD)).toBeNull();
		const allowed: RovingStepOptions = { rtl: false, modifierKeys: [modifier] };
		expect(getRovingStep(moveInput("down", held), 0, items, allowed, NO_FIELD)).toBe(1);
	});

	describe("from a text field", () => {
		it("leaves the arrows to the caret until it reaches the end it moves toward", () => {
			const items = list(3);
			expect(getRovingStep(moveInput("right"), 1, items, LTR, field(2))).toBeNull();
			expect(getRovingStep(moveInput("right"), 1, items, LTR, field(0))).toBeNull();
			expect(getRovingStep(moveInput("right"), 1, items, LTR, field(4))).toBe(2);
			expect(getRovingStep(moveInput("left"), 1, items, LTR, field(0))).toBe(0);
		});

		it("keeps the arrows while Shift selects, text is selected, or the field has no caret", () => {
			const items = list(3);
			expect(
				getRovingStep(
					moveInput("right", { shiftKey: true }),
					1,
					items,
					{ rtl: false, modifierKeys: ["shiftKey"] },
					field(4),
				),
			).toBeNull();
			const selected = { textInput: { selectionStart: 1, selectionEnd: 3, length: 4 } };
			expect(getRovingStep(moveInput("right"), 1, items, LTR, selected)).toBeNull();
			const noCaret = { textInput: { selectionStart: null, selectionEnd: null, length: 0 } };
			expect(getRovingStep(moveInput("right"), 1, items, LTR, noCaret)).toBeNull();
		});
	});

	// A text field's caret moves along a row follow the field's own text direction, which can differ
	// from the group's; moving between items still follows the group's direction.
	describe("caret direction in a right-to-left row", () => {
		const items = list(3);

		it("follows a left-to-right field's caret", () => {
			// Right at the start and Left at the end move the caret into the text.
			expect(getRovingStep(moveInput("right"), 1, items, RTL, field(0, false))).toBeNull();
			expect(getRovingStep(moveInput("left"), 1, items, RTL, field(4, false))).toBeNull();
			// Right at the end leaves the field, to the previous item in a right-to-left row.
			expect(getRovingStep(moveInput("right"), 1, items, RTL, field(4, false))).toBe(0);
			expect(getRovingStep(moveInput("left"), 1, items, RTL, field(0, false))).toBe(2);
		});

		it("keeps the row's caret moves for a field without a direction of its own", () => {
			for (const rtl of [undefined, null]) {
				expect(getRovingStep(moveInput("left"), 1, items, RTL, field(4, rtl))).toBe(2);
				expect(getRovingStep(moveInput("right"), 1, items, RTL, field(0, rtl))).toBe(0);
			}
		});

		it("keeps every move while the caret is inside the text", () => {
			expect(getRovingStep(moveInput("right"), 1, items, RTL, field(2, false))).toBeNull();
			expect(getRovingStep(moveInput("left"), 1, items, RTL, field(2, false))).toBeNull();
		});
	});

	describe("options", () => {
		it("moves along one axis only with an orientation, leaving the other axis's moves alone", () => {
			const items = list(3);
			const horizontal = { ...LTR, orientation: "horizontal" as const };
			const vertical = { ...LTR, orientation: "vertical" as const };
			expect(getRovingStep(moveInput("right"), 0, items, horizontal, NO_FIELD)).toBe(1);
			expect(getRovingStep(moveInput("down"), 0, items, horizontal, NO_FIELD)).toBeNull();
			expect(getRovingStep(moveInput("down"), 0, items, vertical, NO_FIELD)).toBe(1);
			expect(getRovingStep(moveInput("right"), 0, items, vertical, NO_FIELD)).toBeNull();
		});

		it("stays at the ends without loopFocus", () => {
			const items = list(3);
			const options = { ...LTR, loopFocus: false };
			expect(getRovingStep(moveInput("right"), 2, items, options, NO_FIELD)).toBeNull();
			expect(getRovingStep(moveInput("left"), 0, items, options, NO_FIELD)).toBeNull();
			expect(getRovingStep(moveInput("right"), 1, items, options, NO_FIELD)).toBe(2);
		});

		it("goes to the first and last enabled items only when allowed", () => {
			const items = list(5, { disabled: [0, 4] });
			expect(getRovingStep(moveInput("first"), 2, items, LTR, NO_FIELD)).toBeNull();
			const options = { ...LTR, homeAndEnd: true };
			expect(getRovingStep(moveInput("first"), 2, items, options, NO_FIELD)).toBe(1);
			expect(getRovingStep(moveInput("last"), 2, items, options, NO_FIELD)).toBe(3);
		});

		it("skips the indices the component gives, and keeps aria-disabled items reachable then", () => {
			const items = list(4, { disabled: [1] });
			const options = { ...LTR, disabledIndices: [2] };
			expect(getRovingStep(moveInput("right"), 0, items, LTR, NO_FIELD)).toBe(2);
			expect(getRovingStep(moveInput("right"), 0, items, options, NO_FIELD)).toBe(1);
			expect(getRovingStep(moveInput("right"), 1, items, options, NO_FIELD)).toBe(3);
		});
	});
});

describe("isRovingMove", () => {
	it("takes the arrows and the first and last items, and leaves a page", () => {
		const moves: Move[] = ["left", "right", "up", "down", "first", "last", "pageUp", "pageDown"];
		expect(moves.filter(isRovingMove)).toEqual(["left", "right", "up", "down", "first", "last"]);
	});
});

describe("getSkippedIndices", () => {
	it("skips items disabled and not focusable when disabled, and keeps the rest", () => {
		const facts = () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "" });
		const items = [
			{ disabled: false, focusableWhenDisabled: false },
			{ disabled: true, focusableWhenDisabled: true },
			{ disabled: true, focusableWhenDisabled: false },
			null,
		];
		const entries = items.map((metadata, index) => ({
			index,
			element: {},
			registration: { metadata, facts },
		}));
		expect(getSkippedIndices(entries)).toEqual([2]);
	});
});
