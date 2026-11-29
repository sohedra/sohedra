// The roving tab stop's step as facts in and an outcome out: the arrows along both axes or one,
// wrapping at the ends or not, Home and End, Left and Right in right-to-left text, the disabled,
// hidden and skipped items, the modifiers that stop it, and a text field keeping its caret's keys.
import { describe, expect, it } from "vitest";

import type { ItemInfo, NavigableList } from "../../../src/foundation/collection/index.js";
import {
	getRovingStep,
	type ModifierKey,
	type RovingStepOptions,
} from "../../../src/foundation/composite/index.js";
import type { KeyInput, TextDirection } from "../../../src/foundation/kernel/index.js";

/** A list of `size` items, those at `disabled` disabled and those at `hidden` hidden. */
function list(
	size: number,
	options: { disabled?: number[]; hidden?: number[] } = {},
): NavigableList {
	return {
		size,
		facts: (index): ItemInfo => ({
			label: String(index),
			disabled: options.disabled?.includes(index) ?? false,
			hidden: options.hidden?.includes(index) ?? false,
			nativelyDisabled: false,
		}),
	};
}

function key(value: string, modifiers: Partial<KeyInput> = {}): KeyInput {
	return {
		key: value,
		shiftKey: false,
		ctrlKey: false,
		altKey: false,
		metaKey: false,
		composing: false,
		...modifiers,
	};
}

const LTR: RovingStepOptions = { rtl: false, modifierKeys: [] };
const RTL: RovingStepOptions = { rtl: true, modifierKeys: [] };
const NO_FIELD = { textInput: null };

/** A field with "abcd", its caret at `caret`, whose own direction is `direction`. */
function field(caret: number, direction?: TextDirection | null) {
	return {
		textInput: {
			selectionStart: caret,
			selectionEnd: caret,
			length: 4,
			direction: direction === undefined ? undefined : () => direction,
		},
	};
}

describe("getRovingStep", () => {
	it("moves forward with ArrowDown and ArrowRight, and back with ArrowUp and ArrowLeft", () => {
		const items = list(3);
		expect(getRovingStep(key("ArrowDown"), 0, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(key("ArrowRight"), 1, items, LTR, NO_FIELD)).toBe(2);
		expect(getRovingStep(key("ArrowUp"), 2, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(key("ArrowLeft"), 1, items, LTR, NO_FIELD)).toBe(0);
	});

	it("wraps around the ends along both axes", () => {
		const items = list(3);
		expect(getRovingStep(key("ArrowDown"), 2, items, LTR, NO_FIELD)).toBe(0);
		expect(getRovingStep(key("ArrowRight"), 2, items, LTR, NO_FIELD)).toBe(0);
		expect(getRovingStep(key("ArrowUp"), 0, items, LTR, NO_FIELD)).toBe(2);
		expect(getRovingStep(key("ArrowLeft"), 0, items, LTR, NO_FIELD)).toBe(2);
	});

	it("swaps Left and Right in right-to-left text", () => {
		const items = list(3);
		expect(getRovingStep(key("ArrowLeft"), 0, items, RTL, NO_FIELD)).toBe(1);
		expect(getRovingStep(key("ArrowRight"), 0, items, RTL, NO_FIELD)).toBe(2);
		expect(getRovingStep(key("ArrowDown"), 0, items, RTL, NO_FIELD)).toBe(1);
	});

	it("skips disabled and hidden items, and wraps to the first and last that can be reached", () => {
		const items = list(5, { disabled: [0, 2], hidden: [4] });
		expect(getRovingStep(key("ArrowDown"), 1, items, LTR, NO_FIELD)).toBe(3);
		expect(getRovingStep(key("ArrowDown"), 3, items, LTR, NO_FIELD)).toBe(1);
		expect(getRovingStep(key("ArrowUp"), 1, items, LTR, NO_FIELD)).toBe(3);
	});

	it("moves nothing for another key, or a list with one item to reach", () => {
		expect(getRovingStep(key("Home"), 1, list(3), LTR, NO_FIELD)).toBeNull();
		expect(getRovingStep(key("Enter"), 1, list(3), LTR, NO_FIELD)).toBeNull();
		expect(
			getRovingStep(key("ArrowDown"), 0, list(2, { disabled: [1] }), LTR, NO_FIELD),
		).toBeNull();
	});

	it.each([
		["Control", { ctrlKey: true }],
		["Alt", { altKey: true }],
		["Meta", { metaKey: true }],
		["Shift", { shiftKey: true }],
	] as const)("stops on %s unless it is allowed", (modifier, held) => {
		const items = list(3);
		expect(getRovingStep(key("ArrowDown", held), 0, items, LTR, NO_FIELD)).toBeNull();
		const allowed: RovingStepOptions = { rtl: false, modifierKeys: [modifier as ModifierKey] };
		expect(getRovingStep(key("ArrowDown", held), 0, items, allowed, NO_FIELD)).toBe(1);
	});

	describe("from a text field", () => {
		it("leaves the arrows to the caret until it reaches the end it moves toward", () => {
			const items = list(3);
			expect(getRovingStep(key("ArrowRight"), 1, items, LTR, field(2))).toBeNull();
			expect(getRovingStep(key("ArrowRight"), 1, items, LTR, field(0))).toBeNull();
			expect(getRovingStep(key("ArrowRight"), 1, items, LTR, field(4))).toBe(2);
			expect(getRovingStep(key("ArrowLeft"), 1, items, LTR, field(0))).toBe(0);
		});

		it("keeps the arrows while Shift selects, text is selected, or the field has no caret", () => {
			const items = list(3);
			expect(
				getRovingStep(
					key("ArrowRight", { shiftKey: true }),
					1,
					items,
					{ rtl: false, modifierKeys: ["Shift"] },
					field(4),
				),
			).toBeNull();
			const selected = { textInput: { selectionStart: 1, selectionEnd: 3, length: 4 } };
			expect(getRovingStep(key("ArrowRight"), 1, items, LTR, selected)).toBeNull();
			const noCaret = { textInput: { selectionStart: null, selectionEnd: null, length: 0 } };
			expect(getRovingStep(key("ArrowRight"), 1, items, LTR, noCaret)).toBeNull();
		});
	});

	// A text field's caret keys along a row follow the field's own text direction, which can differ
	// from the group's; moving between items still follows the group's direction.
	describe("caret direction in a right-to-left row", () => {
		const items = list(3);

		it("follows a left-to-right field's caret", () => {
			// ArrowRight at the start and ArrowLeft at the end move the caret into the text.
			expect(getRovingStep(key("ArrowRight"), 1, items, RTL, field(0, "ltr"))).toBeNull();
			expect(getRovingStep(key("ArrowLeft"), 1, items, RTL, field(4, "ltr"))).toBeNull();
			// ArrowRight at the end leaves the field, to the previous item in a right-to-left row.
			expect(getRovingStep(key("ArrowRight"), 1, items, RTL, field(4, "ltr"))).toBe(0);
			expect(getRovingStep(key("ArrowLeft"), 1, items, RTL, field(0, "ltr"))).toBe(2);
		});

		it("keeps the row's caret keys for a field without a direction of its own", () => {
			for (const direction of [undefined, null]) {
				expect(getRovingStep(key("ArrowLeft"), 1, items, RTL, field(4, direction))).toBe(2);
				expect(getRovingStep(key("ArrowRight"), 1, items, RTL, field(0, direction))).toBe(0);
			}
		});

		it("keeps every key while the caret is inside the text", () => {
			expect(getRovingStep(key("ArrowRight"), 1, items, RTL, field(2, "ltr"))).toBeNull();
			expect(getRovingStep(key("ArrowLeft"), 1, items, RTL, field(2, "ltr"))).toBeNull();
		});
	});

	describe("options", () => {
		it("moves along one axis only with an orientation, leaving the other axis's keys alone", () => {
			const items = list(3);
			const horizontal = { ...LTR, orientation: "horizontal" as const };
			const vertical = { ...LTR, orientation: "vertical" as const };
			expect(getRovingStep(key("ArrowRight"), 0, items, horizontal, NO_FIELD)).toBe(1);
			expect(getRovingStep(key("ArrowDown"), 0, items, horizontal, NO_FIELD)).toBeNull();
			expect(getRovingStep(key("ArrowDown"), 0, items, vertical, NO_FIELD)).toBe(1);
			expect(getRovingStep(key("ArrowRight"), 0, items, vertical, NO_FIELD)).toBeNull();
		});

		it("stays at the ends without loopFocus", () => {
			const items = list(3);
			const options = { ...LTR, loopFocus: false };
			expect(getRovingStep(key("ArrowRight"), 2, items, options, NO_FIELD)).toBeNull();
			expect(getRovingStep(key("ArrowLeft"), 0, items, options, NO_FIELD)).toBeNull();
			expect(getRovingStep(key("ArrowRight"), 1, items, options, NO_FIELD)).toBe(2);
		});

		it("goes Home and End only when allowed, to the first and last enabled items", () => {
			const items = list(5, { disabled: [0, 4] });
			expect(getRovingStep(key("Home"), 2, items, LTR, NO_FIELD)).toBeNull();
			const options = { ...LTR, homeAndEnd: true };
			expect(getRovingStep(key("Home"), 2, items, options, NO_FIELD)).toBe(1);
			expect(getRovingStep(key("End"), 2, items, options, NO_FIELD)).toBe(3);
		});

		it("skips the indices the component gives, and keeps aria-disabled items reachable then", () => {
			const items = list(4, { disabled: [1] });
			const options = { ...LTR, disabledIndices: [2] };
			expect(getRovingStep(key("ArrowRight"), 0, items, LTR, NO_FIELD)).toBe(2);
			expect(getRovingStep(key("ArrowRight"), 0, items, options, NO_FIELD)).toBe(1);
			expect(getRovingStep(key("ArrowRight"), 1, items, options, NO_FIELD)).toBe(3);
		});
	});
});
