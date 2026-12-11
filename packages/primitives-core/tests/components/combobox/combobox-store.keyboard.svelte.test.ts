// The keys of Combobox.Input and Combobox.Chip, and a press around the input: what each key does,
// Escape clearing a closed combobox, Backspace removing the last chip, and the input taking a press
// on its group or chips.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	chipFocusAfterMove,
	comboboxChipMove,
	comboboxInputEnter,
	type ComboboxInputKeyView,
	comboboxInputMove,
	comboboxInputSpace,
} from "../../../src/components/combobox/index.js";
import { type KeyFacts, REASONS } from "../../../src/foundation/kernel/index.js";
import type { Move, MoveInput } from "../../../src/foundation/move/index.js";
import { createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { keyInput } from "../../kit/kit-list.js";
import { event } from "../../kit/kit-stand-ins.js";

const fruits = ["Apple", "Apricot", "Banana"];

function moveInput(move: Move, modifiers: Partial<MoveInput> = {}): MoveInput {
	return { move, shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...modifiers };
}

/** An open, interactive combobox's input, empty, with no chips and nothing highlighted. */
function view(state: Partial<ComboboxInputKeyView> = {}): ComboboxInputKeyView {
	return {
		interactive: true,
		readOnly: false,
		open: true,
		inline: false,
		hasHighlight: false,
		hasText: false,
		chips: null,
		selectedCount: 0,
		caretAtStart: true,
		rtl: false,
		...state,
	};
}

/** What the platform reports of an enabled, empty input with no chips. */
const TEXT = { disabled: false, chips: null, hasText: false, caretAtStart: true, rtl: false };

const enter = (state: Partial<ComboboxInputKeyView> = {}, modifiers: Partial<KeyFacts> = {}) =>
	comboboxInputEnter(keyInput("Enter", modifiers), view(state));
const space = (state: Partial<ComboboxInputKeyView> = {}) =>
	comboboxInputSpace(keyInput(" "), view(state));
const moveOn = (move: Move, state: Partial<ComboboxInputKeyView> = {}) =>
	comboboxInputMove(moveInput(move), view(state));

describe("a key on Combobox.Input", () => {
	it("moves the caret to either end with Home and End", () => {
		expect(moveOn("first", { hasText: true })).toBe("caret");
		expect(moveOn("last", { hasText: true })).toBe("caret");
		expect(moveOn("last", { interactive: false })).toBe("ignore");
	});

	it("keeps the popup open after modified keyboard navigation", () => {
		for (const modifier of ["shiftKey", "ctrlKey", "altKey", "metaKey"] as const) {
			expect(enter({ hasHighlight: true }, { [modifier]: true })).toBe("ignore");
			expect(comboboxInputMove(moveInput("first", { [modifier]: true }), view())).toBe("ignore");
		}
	});

	it("does not select an item for an IME keydown without a highlight", () => {
		const composing = keyInput("Enter", { composing: true });
		expect(comboboxInputEnter(composing, view())).toBe("ignore");
		expect(comboboxInputEnter(composing, view({ hasHighlight: true }))).toBe("ignore");
	});

	it("presses the highlighted item with Space in an empty input", () => {
		expect(space({ hasHighlight: true })).toBe("select");
	});

	it("ignores Space in an empty input without a highlighted item", () => {
		expect(space()).toBe("block");
		expect(space({ open: false })).toBe("ignore");
	});

	it("types Space into a non-empty input with a highlighted item", () => {
		expect(space({ hasHighlight: true, hasText: true })).toBe("ignore");
	});

	it("selects the highlighted item with Enter", () => {
		expect(enter({ hasHighlight: true })).toBe("select");
	});

	it("does not prevent Enter when no item is highlighted", () => {
		expect(enter()).toBe("close");
		expect(enter({ open: false })).toBe("ignore");
	});

	it("keeps input value on Enter when inline and no item is highlighted", () => {
		expect(enter({ inline: true })).toBe("ignore");
	});

	it("should not submit the form with Enter on a highlighted item when readOnly", () => {
		const readOnly = { interactive: false, readOnly: true, hasHighlight: true };
		expect(enter(readOnly)).toBe("block");
		expect(space(readOnly)).toBe("ignore");
		expect(enter({ interactive: false, hasHighlight: true })).toBe("ignore");
	});

	it("focuses the last chip with ArrowLeft after tabbing from a chip back to the input", () => {
		const chips = { chips: 2, selectedCount: 2, hasText: true };
		expect(moveOn("left", chips)).toBe("to-chips");
		expect(moveOn("left", { ...chips, caretAtStart: false })).toBe("ignore");
		expect(moveOn("right", { ...chips, rtl: true })).toBe("to-chips");
		expect(moveOn("left", { ...chips, selectedCount: 0 })).toBe("ignore");
	});

	it("keeps focus on the input when navigating toward chips but none are rendered", () => {
		expect(moveOn("left", { chips: 0, selectedCount: 2 })).toBe("ignore");
	});

	it("reads its combobox's state beside what the input reports", () => {
		const { store, props } = createCombobox({ items: fruits, readOnly: true });
		store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
		flushSync();
		store.setIndices({ activeIndex: 0 });
		const editing = store.inputEditing;

		expect(editing.enter(keyInput("Enter"), TEXT)).toBe("block");
		props.readOnly = false;
		expect(editing.enter(keyInput("Enter"), TEXT)).toBe("select");
		expect(editing.enter(keyInput("Enter"), { ...TEXT, disabled: true })).toBe("ignore");
		expect(editing.space(keyInput(" "), TEXT)).toBe("select");
		expect(editing.move(moveInput("first"), TEXT)).toBe("caret");
	});
});

describe("Escape on a closed combobox", () => {
	it("clears a closed multiple value on Escape and stops propagation", () => {
		const onValueChange = vi.fn();
		const { store } = createCombobox({
			items: fruits,
			multiple: true,
			defaultValue: ["Apple"],
			defaultInputValue: "Ap",
			onValueChange,
		});
		expect(store.inputValue).toBe("Ap");

		expect(store.inputEditing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(true);
		flushSync();

		expect(store.value).toEqual([]);
		expect(onValueChange.mock.lastCall?.[1]).toMatchObject({ reason: REASONS.escapeKey });
		expect(store.inputValue).toBe("");
	});

	it("leaves Escape to a mounted popup, and does nothing while disabled", () => {
		const { store, props } = createCombobox({ items: fruits, defaultValue: "Apple" });
		store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
		flushSync();
		expect(store.inputEditing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(false);
		expect(store.value).toBe("Apple");

		props.open = false;
		flushSync();
		const closed = createCombobox({ items: fruits, defaultValue: "Apple", disabled: true });
		const editing = closed.store.inputEditing;
		expect(editing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(false);
		expect(closed.store.value).toBe("Apple");
	});

	it("leaves a modified Escape alone", () => {
		const { store } = createCombobox({ items: fruits, defaultValue: "Apple" });
		const shifted = keyInput("Escape", { shiftKey: true });
		expect(store.inputEditing.escape(shifted, TEXT, event("keydown"))).toBe(false);
		flushSync();
		expect(store.value).toBe("Apple");
	});

	it("lets Escape propagate when a closed multiple value is already empty", () => {
		const { store } = createCombobox({ items: fruits, multiple: true });
		expect(store.inputEditing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(false);
	});

	it("lets Escape propagate from a closed inline combobox", () => {
		const { store } = createCombobox({ items: fruits, inline: true, defaultValue: "Apple" });
		expect(store.inputEditing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(false);
	});

	it("lets Escape propagate when the owner allows it", () => {
		const { store } = createCombobox({
			items: fruits,
			defaultValue: "Apple",
			onValueChange: (_value: unknown, details: { allowPropagation(): void }) =>
				details.allowPropagation(),
		});
		expect(store.inputEditing.escape(keyInput("Escape"), TEXT, event("keydown"))).toBe(false);
	});
});

describe("Backspace in an empty input", () => {
	it("removes the last rendered chip when pressing Backspace in an empty input", () => {
		const { store } = createCombobox({
			items: fruits,
			multiple: true,
			defaultValue: ["Apple", "Apricot", "Banana"],
		});
		store.inputEditing.erase(keyInput("Backspace"), { ...TEXT, chips: 2 }, event("keydown"));
		flushSync();
		expect(store.value).toEqual(["Apple", "Banana"]);
	});

	it("removes nothing from an input that holds text, outside the chips, or with a modifier", () => {
		const { store } = createCombobox({ items: fruits, multiple: true, defaultValue: ["Apple"] });
		const editing = store.inputEditing;
		const backspace = keyInput("Backspace");

		expect(editing.erase(backspace, { ...TEXT, chips: 1, hasText: true }, event("keydown"))).toBe(
			false,
		);
		expect(editing.erase(backspace, TEXT, event("keydown"))).toBe(false);
		const ctrl = keyInput("Backspace", { ctrlKey: true });
		expect(editing.erase(ctrl, { ...TEXT, chips: 1 }, event("keydown"))).toBe(false);
		flushSync();
		expect(store.value).toEqual(["Apple"]);
	});

	it("removes the last selected value when no chips are rendered", () => {
		const { store } = createCombobox({
			items: fruits,
			multiple: true,
			defaultValue: ["Apple", "Apricot"],
		});
		store.inputEditing.erase(keyInput("Backspace"), { ...TEXT, chips: 0 }, event("keydown"));
		flushSync();
		expect(store.value).toEqual(["Apple"]);
	});

	it("clears active highlight when removing the highlighted chip item", () => {
		const { store } = createCombobox({ items: fruits, multiple: true, defaultValue: ["Apple"] });
		store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
		flushSync();
		store.setIndices({ activeIndex: 0 });

		store.inputEditing.erase(keyInput("Backspace"), { ...TEXT, chips: 1 }, event("keydown"));
		flushSync();

		expect(store.activeIndex).toBe(null);
	});
});

describe("a move on Combobox.Chip", () => {
	it("should handle keyboard navigation when enabled", () => {
		expect(comboboxChipMove("left", false)).toBe("previous");
		expect(comboboxChipMove("right", false)).toBe("next");
		expect(chipFocusAfterMove("previous", 1, 3)).toBe(0);
		expect(chipFocusAfterMove("next", 1, 3)).toBe(2);
		expect(chipFocusAfterMove("previous", 0, 3)).toBe(undefined);
		expect(chipFocusAfterMove("next", 2, 3)).toBe(undefined);
	});

	it("mirrors chip keyboard navigation in RTL mode", () => {
		expect(comboboxChipMove("right", true)).toBe("previous");
		expect(comboboxChipMove("left", true)).toBe("next");
	});

	it("opens the popup and returns to the input on a vertical move", () => {
		expect(comboboxChipMove("down", false)).toBe("open");
		expect(comboboxChipMove("up", false)).toBe("open");
		expect(chipFocusAfterMove("open", 1, 3)).toBe(undefined);
	});

	it("stays on the chip for a move to either end", () => {
		expect(comboboxChipMove("first", false)).toBe("none");
		expect(chipFocusAfterMove("none", 1, 3)).toBe(1);
	});
});

describe("a press around the input", () => {
	it("focuses the input and opens when clicking input-group padding around chips", () => {
		const { store } = createCombobox({ items: fruits });
		const focusInput = vi.fn();

		store.inputEditing.pressAround(event("mousedown"), focusInput);
		flushSync();

		expect(focusInput).toHaveBeenCalledOnce();
		expect(store.popup.open).toBe(true);
		expect(store.popup.openChangeReason).toBe(REASONS.inputPress);
	});

	it("focuses the input without opening when openOnInputClick is false", () => {
		const { store } = createCombobox({ items: fruits, openOnInputClick: false });
		const focusInput = vi.fn();

		store.inputEditing.pressAround(event("mousedown"), focusInput);
		flushSync();

		expect(focusInput).toHaveBeenCalledOnce();
		expect(store.popup.open).toBe(false);
	});

	it("focuses the input and opens when readOnly", () => {
		const { store } = createCombobox({ items: fruits, readOnly: true });
		const focusInput = vi.fn();

		store.inputEditing.pressAround(event("mousedown"), focusInput);
		flushSync();

		expect(focusInput).toHaveBeenCalledOnce();
		expect(store.popup.open).toBe(true);
	});

	it("does not focus or open when disabled", () => {
		const { store } = createCombobox({ items: fruits, disabled: true });
		const focusInput = vi.fn();

		store.inputEditing.pressAround(event("mousedown"), focusInput);
		flushSync();

		expect(focusInput).not.toHaveBeenCalled();
		expect(store.popup.open).toBe(false);
	});
});
