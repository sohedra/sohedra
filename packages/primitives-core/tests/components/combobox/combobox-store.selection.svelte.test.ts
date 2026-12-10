// ComboboxStore's selection: an item press selects (toggles in multiple mode) and closes, an
// outside input shows the selected label, emptying it clears a single selection, links, the
// pressed item and key a selection reports, and an autocomplete's press filling its input.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const fruits = ["Apple", "Apricot", "Banana"];

type Combobox = ReturnType<typeof createCombobox>["store"];

function open(store: Combobox) {
	store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
	flushSync();
}

/** The user types `text` into the input, which opens the popup as the Input part does. */
function typeText(store: Combobox, text: string) {
	store.steps.setInputValue(text, changeDetails(REASONS.inputChange, "input"), {
		typed: true,
		edit: true,
	});
	store.steps.requestOpen(true, changeDetails(REASONS.inputChange, "input"));
	flushSync();
}

/** The user empties the input: an edit that opens nothing. */
function empty(store: Combobox) {
	store.steps.setInputValue("", changeDetails(REASONS.inputChange, "input"), {
		typed: true,
		edit: true,
	});
	flushSync();
}

function press(store: Combobox, value: unknown, href: string | null = null) {
	store.selectItem(value, event("click"), href);
	flushSync();
}

describe("ComboboxStore", () => {
	describe("selecting items", () => {
		it("selects a pressed item and closes, reporting the press", () => {
			const onValueChange = vi.fn();
			const onOpenChange = vi.fn();
			const { store } = createCombobox({ items: fruits, onValueChange, onOpenChange });
			open(store);
			press(store, "Banana");
			expect(store.value).toBe("Banana");
			expect(store.open).toBe(false);
			expect(onValueChange).toHaveBeenCalledWith(
				"Banana",
				expect.objectContaining({ reason: REASONS.itemPress }),
			);
			expect(onOpenChange).toHaveBeenLastCalledWith(
				false,
				expect.objectContaining({ reason: REASONS.itemPress }),
			);
		});

		it("shows the selected label in an outside input, and relabels it with a new accessor", () => {
			const { store, props } = createCombobox({
				items: [{ id: 1, name: "Apple" }],
				itemToStringLabel: (item: { name: string }) => item.name,
			});
			store.elements.setInput(element("input"), false);
			open(store);
			press(store, { id: 1, name: "Apple" });
			expect(store.inputValue).toBe("Apple");
			expect(store.inputMatchesSelectedValue).toBe(true);

			props.itemToStringLabel = (item: { name: string }) => item.name.toUpperCase();
			flushSync();
			expect(store.inputValue).toBe("APPLE");
		});

		it("shows a controlled value's label in an outside input", () => {
			const { store, props } = createCombobox({ items: fruits, value: "Apple" });
			store.elements.setInput(element("input"), false);
			flushSync();
			props.value = "Banana";
			flushSync();
			expect(store.inputValue).toBe("Banana");
		});

		it("keeps the value and the popup when the owner cancels the change", () => {
			const { store } = createCombobox({
				items: fruits,
				onValueChange: (_value: unknown, details: { cancel(): void }) => details.cancel(),
			});
			open(store);
			press(store, "Banana");
			expect(store.hasSelectedValue).toBe(false);
			expect(store.open).toBe(true);
		});

		it("toggles items in multiple mode and stays open", () => {
			const { store } = createCombobox({ items: fruits, multiple: true });
			open(store);
			press(store, "Apple");
			press(store, "Banana");
			expect(store.value).toEqual(["Apple", "Banana"]);
			press(store, "Apple");
			expect(store.value).toEqual(["Banana"]);
			expect(store.open).toBe(true);
		});

		it("clears the query a multiple selection was filtered by, in a popup input", () => {
			const { store } = createCombobox(
				{ items: fruits, multiple: true },
				{ platformView: { inputText: () => "ap" } },
			);
			store.elements.setInput(element("input"), true);
			typeText(store, "ap");
			press(store, "Apricot");
			expect(store.value).toEqual(["Apricot"]);
			expect(store.inputValue).toBe("");
			expect(store.open).toBe(true);
		});

		it("closes an outside input's filtered multiple selection", () => {
			const { store } = createCombobox(
				{ items: fruits, multiple: true },
				{ platformView: { inputText: () => "ap" } },
			);
			store.elements.setInput(element("input"), false);
			typeText(store, "ap");
			press(store, "Apple");
			expect(store.open).toBe(false);
		});

		it("leaves a pressed link to the link, closing only for an in-page one", () => {
			const { store } = createCombobox({ items: fruits });
			open(store);
			press(store, "Apple", "https://example.com/apple");
			expect(store.open).toBe(true);
			expect(store.hasSelectedValue).toBe(false);
			press(store, "Apple", "#apple");
			expect(store.open).toBe(false);
			expect(store.hasSelectedValue).toBe(false);
		});

		it("fills an autocomplete's input with a pressed item's label", () => {
			const { store } = createAutocomplete({ items: fruits });
			store.popup.setPopupElement(element("popup"));
			open(store);
			press(store, "Banana");
			expect(store.inputValue).toBe("Banana");
			expect(store.open).toBe(false);
		});
	});

	describe("editing an outside input", () => {
		it("clears a single selection when the user empties the input, and closes", () => {
			const onValueChange = vi.fn();
			const { store } = createCombobox({
				items: fruits,
				defaultValue: "Apple",
				openOnInputClick: false,
				onValueChange,
			});
			store.elements.setInput(element("input"), false);
			typeText(store, "Ap");
			empty(store);
			expect(store.value).toBe(null);
			expect(store.open).toBe(false);
			expect(onValueChange).toHaveBeenLastCalledWith(
				null,
				expect.objectContaining({ reason: REASONS.inputClear }),
			);
		});

		it("keeps the popup open on emptying when the input opens on click", () => {
			const { store } = createCombobox({ items: fruits, defaultValue: "Apple" });
			store.elements.setInput(element("input"), false);
			typeText(store, "Ap");
			empty(store);
			expect(store.value).toBe(null);
			expect(store.open).toBe(true);
		});

		it("keeps the selection when the owner rejects the edit", () => {
			const { store } = createCombobox({
				items: fruits,
				defaultValue: "Apple",
				onInputValueChange: (_value: string, details: { cancel(): void }) => details.cancel(),
			});
			store.elements.setInput(element("input"), false);
			flushSync();
			empty(store);
			expect(store.value).toBe("Apple");
			expect(store.inputValue).toBe("Apple");
		});
	});

	describe("item presses", () => {
		it("hands the key that clicked the highlighted item to its selection, once", () => {
			const { store } = createCombobox();
			const key = event("keydown");
			store.itemPress.keySelecting(key);
			expect(store.itemPress.takeSelectionEvent()).toBe(key);
			expect(store.itemPress.takeSelectionEvent()).toBe(null);
		});

		it("forgets a pressed item when the popup closes", () => {
			const { store } = createCombobox({ items: fruits });
			const item = element("item");
			open(store);
			store.itemPress.pressStarted(item);
			expect(store.itemPress.takePressedItem()).toBe(item);
			expect(store.itemPress.takePressedItem()).toBe(null);

			store.itemPress.pressStarted(item);
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			flushSync();
			expect(store.itemPress.takePressedItem()).toBe(null);
		});
	});
});
