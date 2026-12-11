// The filter input's key table: what a key does while the input owns the keyboard, by the list's
// orientation and direction, whether an item is highlighted, whether the input has text and where
// its caret is. Menu passes the caret; Select's vertical list passes none.

import { describe, expect, it } from "vitest";

import {
	type FilterKeyAction,
	type FilterKeyFacts,
	filterKeyAction,
	isTypingKey,
} from "../../../src/foundation/filter/index.js";
import type { KeyFacts } from "../../../src/foundation/kernel/index.js";
import { keyInput } from "../../kit/kit-list.js";

/** A row: the case, the key, whether an item is highlighted, whether the input has text, the action. */
type Row = [string, KeyFacts, boolean, boolean, FilterKeyAction, boolean?];

/** The facts of a list without a submenu trigger highlighted, its caret at both ends of no text. */
function facts(overrides: Partial<FilterKeyFacts>): FilterKeyFacts {
	return {
		orientation: "vertical",
		rtl: false,
		hasHighlight: false,
		highlightOpensSubmenu: false,
		hasText: false,
		...overrides,
	};
}

describe("filterKeyAction", () => {
	it.each<Row>([
		[
			"Enter during an IME composition",
			keyInput("Enter", { composing: true }),
			true,
			true,
			"ignore",
		],
		["Tab", keyInput("Tab"), true, false, "ignore"],
		["Shift+Tab", keyInput("Tab", { shiftKey: true }), false, false, "close"],
		["Enter on a highlight", keyInput("Enter"), true, false, "activate"],
		["Enter without a highlight", keyInput("Enter"), false, true, "block"],
		["a character", keyInput("a"), true, false, "edit"],
		["Space on a highlight in an empty input", keyInput(" "), true, false, "activate"],
		["Space without a highlight in an empty input", keyInput(" "), false, false, "block"],
		["Space on a highlight in a non-empty input", keyInput(" "), true, true, "edit"],
		["Shift+Space in an empty input", keyInput(" ", { shiftKey: true }), true, false, "edit"],
		["Shift+ArrowDown", keyInput("ArrowDown", { shiftKey: true }), true, true, "edit"],
		["Ctrl+ArrowLeft", keyInput("ArrowLeft", { ctrlKey: true }), true, true, "edit"],
		["Shift+Escape", keyInput("Escape", { shiftKey: true }), true, true, "navigate"],
		["ArrowDown", keyInput("ArrowDown"), false, true, "navigate"],
		["Home without a highlight", keyInput("Home"), false, false, "edit"],
		["Home on a highlight in an empty input", keyInput("Home"), true, false, "navigate"],
		["Home on a highlight in a non-empty input", keyInput("Home"), true, true, "edit"],
		["ArrowRight on a submenu trigger", keyInput("ArrowRight"), true, false, "submenu", true],
		["ArrowLeft on a submenu trigger", keyInput("ArrowLeft"), true, false, "submenu", true],
		["ArrowRight on an item in a non-empty input", keyInput("ArrowRight"), true, true, "edit"],
		["ArrowLeft on an item in an empty input", keyInput("ArrowLeft"), true, false, "navigate"],
		["ArrowLeft in a non-empty input", keyInput("ArrowLeft"), false, true, "edit"],
		["ArrowLeft in an empty input", keyInput("ArrowLeft"), false, false, "navigate"],
		["Escape", keyInput("Escape"), true, true, "navigate"],
	])(
		"in a vertical list: %s",
		(_, input, hasHighlight, hasText, expected, opensSubmenu = false) => {
			expect(
				filterKeyAction(
					input,
					facts({
						hasHighlight,
						highlightOpensSubmenu: opensSubmenu,
						hasText,
						caretAtStart: !hasText,
						caretAtEnd: !hasText,
					}),
				),
			).toBe(expected);
		},
	);

	it.each<{
		key: string;
		rtl: boolean;
		caret: "start" | "middle" | "end";
		submenu: boolean;
		expected: FilterKeyAction;
	}>([
		{ rtl: false, key: "ArrowRight", caret: "end", submenu: true, expected: "submenu" },
		{ rtl: false, key: "ArrowRight", caret: "middle", submenu: true, expected: "edit" },
		{ rtl: false, key: "ArrowRight", caret: "start", submenu: true, expected: "edit" },
		{ rtl: false, key: "ArrowRight", caret: "end", submenu: false, expected: "navigate" },
		{ rtl: false, key: "ArrowLeft", caret: "start", submenu: false, expected: "navigate" },
		{ rtl: false, key: "ArrowLeft", caret: "start", submenu: true, expected: "submenu" },
		{ rtl: false, key: "ArrowLeft", caret: "middle", submenu: false, expected: "edit" },
		{ rtl: false, key: "ArrowLeft", caret: "end", submenu: false, expected: "edit" },
		{ rtl: true, key: "ArrowLeft", caret: "end", submenu: true, expected: "submenu" },
		{ rtl: true, key: "ArrowLeft", caret: "middle", submenu: true, expected: "edit" },
		{ rtl: true, key: "ArrowLeft", caret: "start", submenu: true, expected: "edit" },
		{ rtl: true, key: "ArrowLeft", caret: "end", submenu: false, expected: "navigate" },
		{ rtl: true, key: "ArrowRight", caret: "start", submenu: false, expected: "navigate" },
		{ rtl: true, key: "ArrowRight", caret: "start", submenu: true, expected: "submenu" },
		{ rtl: true, key: "ArrowRight", caret: "middle", submenu: false, expected: "edit" },
		{ rtl: true, key: "ArrowRight", caret: "end", submenu: false, expected: "edit" },
	])(
		"in a vertical list with text (right to left: $rtl): $key with the caret at the $caret (submenu: $submenu)",
		({ key, rtl, caret, submenu, expected }) => {
			expect(
				filterKeyAction(
					keyInput(key),
					facts({
						rtl,
						hasHighlight: true,
						highlightOpensSubmenu: submenu,
						hasText: true,
						caretAtStart: caret === "start",
						caretAtEnd: caret === "end",
					}),
				),
			).toBe(expected);
		},
	);

	it.each<Row>([
		["ArrowDown without a highlight", keyInput("ArrowDown"), false, true, "enter-list"],
		["ArrowUp without a highlight", keyInput("ArrowUp"), false, false, "enter-list"],
		["ArrowDown on a submenu trigger", keyInput("ArrowDown"), true, true, "submenu", true],
		["ArrowDown on an item in a non-empty input", keyInput("ArrowDown"), true, true, "edit"],
		["ArrowRight in a non-empty input", keyInput("ArrowRight"), false, true, "edit"],
		["ArrowRight in an empty input", keyInput("ArrowRight"), false, false, "navigate"],
		["ArrowRight on a highlight", keyInput("ArrowRight"), true, true, "navigate"],
	])(
		"in a horizontal list: %s",
		(_, input, hasHighlight, hasText, expected, opensSubmenu = false) => {
			expect(
				filterKeyAction(
					input,
					facts({
						orientation: "horizontal",
						hasHighlight,
						highlightOpensSubmenu: opensSubmenu,
						hasText,
						caretAtStart: !hasText,
						caretAtEnd: !hasText,
					}),
				),
			).toBe(expected);
		},
	);

	it.each<Row>([
		["ArrowLeft in a non-empty input", keyInput("ArrowLeft"), true, true, "edit"],
		["ArrowRight in a non-empty input", keyInput("ArrowRight"), false, true, "edit"],
		["ArrowLeft in an empty input", keyInput("ArrowLeft"), true, false, "navigate"],
		["ArrowRight in an empty input", keyInput("ArrowRight"), false, false, "navigate"],
		["ArrowDown without a highlight", keyInput("ArrowDown"), false, true, "navigate"],
		["Home in a non-empty input", keyInput("Home"), true, true, "edit"],
		["End on a highlight in an empty input", keyInput("End"), true, false, "navigate"],
	])(
		"in a vertical list without the caret (a select): %s",
		(_, input, hasHighlight, hasText, expected) => {
			expect(filterKeyAction(input, facts({ hasHighlight, hasText }))).toBe(expected);
		},
	);
});

describe("isTypingKey", () => {
	it.each<[string, KeyFacts, boolean]>([
		["a letter", keyInput("a"), true],
		["Space", keyInput(" "), false],
		["a named key", keyInput("Enter"), false],
		["a shortcut", keyInput("a", { ctrlKey: true }), false],
		["an Alt character", keyInput("a", { altKey: true }), false],
	])("is %s a typing key", (_name, input, typing) => {
		expect(isTypingKey(input)).toBe(typing);
	});
});
