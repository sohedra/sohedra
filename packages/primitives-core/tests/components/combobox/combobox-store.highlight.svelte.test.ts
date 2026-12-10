// ComboboxStore's highlight: its reports, `autoHighlight`'s first result, a user's highlight
// following its item through refreshed results, a shrinking list, the selected item a clear
// returns to, and a kept-mounted dialog's close ending the highlight.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element, event } from "../../kit/kit-stand-ins.js";

const fruits = ["Apple", "Apricot", "Banana"];

type Combobox = ReturnType<typeof createCombobox>["store"];

function open(store: Combobox, reason: string = REASONS.triggerPress) {
	store.steps.requestOpen(true, changeDetails(reason));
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

/** The user moves the highlight to `index` with a key. */
function arrowTo(store: Combobox, index: number | null) {
	store.highlight.navigate(index, "keyboard", event("keydown"));
	flushSync();
}

/** What `onItemHighlighted` heard: each call's value, reason and index. */
function heard(onItemHighlighted: ReturnType<typeof vi.fn>) {
	return onItemHighlighted.mock.calls.map(([value, details]) => [
		value,
		details.reason,
		details.index,
	]);
}

describe("ComboboxStore", () => {
	describe("highlight", () => {
		it("reports each highlighted item with the input that moved it", () => {
			const onItemHighlighted = vi.fn();
			const { store } = createCombobox({ items: fruits, onItemHighlighted });
			open(store);
			arrowTo(store, 1);
			store.highlight.navigate(2, "pointer", event("pointermove"));
			flushSync();
			expect(store.highlight.byPointer).toBe(true);
			arrowTo(store, null);
			expect(heard(onItemHighlighted)).toEqual([
				["Apricot", REASONS.keyboard, 1],
				["Banana", REASONS.pointer, 2],
				[undefined, REASONS.keyboard, -1],
			]);
		});

		it("ignores automatic moves while closed", () => {
			const { store } = createCombobox({ items: fruits });
			store.highlight.navigate(1, undefined, undefined);
			flushSync();
			expect(store.activeIndex).toBe(null);
		});

		it("highlights the first result of a typed query with autoHighlight", () => {
			const onItemHighlighted = vi.fn();
			const { store } = createCombobox({ items: fruits, autoHighlight: true, onItemHighlighted });
			typeText(store, "b");
			expect(store.activeIndex).toBe(0);
			expect(onItemHighlighted).toHaveBeenLastCalledWith(
				"Banana",
				expect.objectContaining({ index: 0 }),
			);
		});

		it("highlights nothing for a typed query without autoHighlight, or for blank text", () => {
			const { store } = createCombobox({ items: fruits });
			typeText(store, "b");
			expect(store.activeIndex).toBe(null);
			const auto = createCombobox({ items: fruits, autoHighlight: true }).store;
			typeText(auto, "  ");
			expect(auto.activeIndex).toBe(null);
		});

		it("highlights the first item as soon as the list has one with autoHighlight always", () => {
			const { store, props } = createCombobox({ items: [], autoHighlight: "always" });
			open(store);
			expect(store.activeIndex).toBe(null);
			props.items = fruits;
			flushSync();
			expect(store.activeIndex).toBe(0);
		});

		it("follows a keyboard highlight to its item's new index when the results refresh", () => {
			const onItemHighlighted = vi.fn();
			const { store, props } = createCombobox({ items: fruits, onItemHighlighted });
			typeText(store, "a");
			arrowTo(store, 2);
			expect(store.candidates[2]).toBe("Banana");

			props.items = ["Banana", "Apple", "Apricot"];
			flushSync();
			expect(store.activeIndex).toBe(0);
			expect(heard(onItemHighlighted).at(-1)).toEqual(["Banana", REASONS.none, 0]);
		});

		it("doesn't follow once the query changes, and clears a highlight past the new end", () => {
			const { store } = createCombobox({ items: fruits });
			typeText(store, "a");
			arrowTo(store, 2);
			typeText(store, "ban");
			expect(store.candidates).toEqual(["Banana"]);
			expect(store.activeIndex).toBe(null);
		});

		it("keeps the user's highlight when list navigation proposes the same selection's index", () => {
			const { store } = createCombobox({ items: fruits, defaultValue: "Banana" });
			open(store);
			arrowTo(store, 0);
			store.highlight.navigate(2, undefined, undefined);
			flushSync();
			expect(store.activeIndex).toBe(0);
		});

		it("counts the first highlight of an arrow-key opening as the user's", () => {
			const { store, props } = createCombobox({ items: fruits });
			open(store, REASONS.listNavigation);
			store.highlight.navigate(1, undefined, undefined);
			flushSync();
			expect(store.activeIndex).toBe(1);
			// The user's choice follows its item.
			props.items = ["Apricot", "Apple", "Banana"];
			flushSync();
			expect(store.activeIndex).toBe(0);
		});

		describe("after a clear", () => {
			it("returns to the selected item once a popup input's query is cleared", () => {
				const { store, platform } = createCombobox(
					{ items: fruits, defaultValue: "Banana" },
					{ platformView: { inputText: () => "" } },
				);
				store.elements.setInput(element("input"), true);
				typeText(store, "ap");
				arrowTo(store, 1);
				store.steps.setInputValue("", changeDetails(REASONS.inputClear));
				flushSync();
				platform.scheduler.runMicrotasks();
				flushSync();
				expect(store.candidates[store.activeIndex ?? -1]).toBe("Banana");
			});

			it("keeps the item a multiple selection just added highlighted through its clear", () => {
				let shown = "ap";
				const { store, platform } = createCombobox(
					{ items: fruits, multiple: true, defaultValue: ["Banana"] },
					{ platformView: { inputText: () => shown } },
				);
				store.elements.setInput(element("input"), true);
				typeText(store, "ap");
				arrowTo(store, 1);
				shown = "";
				store.selectItem("Apricot", event("click"), null);
				flushSync();
				platform.scheduler.runMicrotasks();
				flushSync();
				expect(store.value).toEqual(["Banana", "Apricot"]);
				expect(store.candidates[store.activeIndex ?? -1]).toBe("Apricot");
			});

			it("drops the highlight when a selection clear leaves nothing selected", () => {
				const { store, platform } = createCombobox(
					{ items: fruits, multiple: true },
					{ platformView: { inputText: () => "" } },
				);
				store.elements.setInput(element("input"), true);
				typeText(store, "ap");
				arrowTo(store, 0);
				store.steps.setInputValue("", changeDetails(REASONS.inputClear));
				flushSync();
				platform.scheduler.runMicrotasks();
				flushSync();
				expect(store.activeIndex).toBe(null);
			});

			it("returns to the first item without a selection, with autoHighlight always", () => {
				const { store, platform } = createCombobox(
					{ items: fruits, autoHighlight: "always" },
					{ platformView: { inputText: () => "" } },
				);
				store.elements.setInput(element("input"), true);
				typeText(store, "ban");
				store.steps.setInputValue("", changeDetails(REASONS.inputChange, "input"), {
					typed: true,
				});
				flushSync();
				platform.scheduler.runMicrotasks();
				flushSync();
				expect(store.activeIndex).toBe(0);
			});

			it("restores nothing while the input shows a query again", () => {
				const { store, platform } = createCombobox(
					{ items: fruits, defaultValue: "Banana" },
					{ platformView: { inputText: () => "a" } },
				);
				store.elements.setInput(element("input"), true);
				typeText(store, "ap");
				arrowTo(store, 1);
				store.steps.setInputValue("", changeDetails(REASONS.inputClear));
				flushSync();
				platform.scheduler.runMicrotasks();
				flushSync();
				expect(store.activeIndex).toBe(1);
			});
		});

		it("ends the highlight when a kept-mounted dialog's close hides its inline list", () => {
			const onItemHighlighted = vi.fn();
			const { store } = createCombobox(
				{ items: fruits, inline: true, onItemHighlighted },
				{ platformView: { inlineInDialog: () => true } },
			);
			open(store);
			arrowTo(store, 1);
			onItemHighlighted.mockClear();
			store.steps.requestOpen(false, changeDetails(REASONS.escapeKey, "keydown"));
			store.steps.setInputValue("", changeDetails(REASONS.inputClear));
			flushSync();
			expect(store.highlight.hidden).toBe(true);
			expect(heard(onItemHighlighted)).toEqual([[undefined, REASONS.none, -1]]);
		});
	});
});
