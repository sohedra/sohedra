// ComboboxStore's highlight: its reports, `autoHighlight`'s first result (also of late items), a
// highlight following its item through refreshed results, a shrinking list, the selected item a
// clear returns to, and a kept-mounted dialog's close ending the highlight.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxClearStore } from "../../../src/components/combobox/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createCombobox, createComboboxUser } from "../../kit/kit-combobox.svelte.js";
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

	describe("autoHighlight with asynchronous items", () => {
		/** An auto-highlighting combobox the app filters, whose items arrive after typing. */
		function asyncUser(props: Record<string, unknown> = {}, unbound: "open"[] = []) {
			return createComboboxUser(
				{ items: [], autoHighlight: true, filter: null, ...props },
				{},
				{ unbound },
			);
		}

		function rejectTypedOpen(open: boolean, details: { reason: string; cancel(): void }) {
			if (open && details.reason === REASONS.inputChange) {
				details.cancel();
			}
		}

		it.each(["items", "filteredItems"] as const)(
			"highlights a candidate arriving after typing with %s",
			(prop) => {
				const onItemHighlighted = vi.fn();
				const onValueChange = vi.fn();
				const user = asyncUser({ [prop]: [], onItemHighlighted, onValueChange });
				user.type("32");
				onItemHighlighted.mockClear();
				user.props[prop] = ["32", "320"];
				user.settle();
				expect(user.store.activeIndex).toBe(0);
				expect(onItemHighlighted).toHaveBeenCalledExactlyOnceWith(
					"32",
					expect.objectContaining({ index: 0, reason: REASONS.none }),
				);
				user.enter();
				expect(onValueChange).toHaveBeenCalledExactlyOnceWith("32", expect.anything());
			},
		);

		it("waits for a controlled popup to open", () => {
			const user = asyncUser({ items: ["32"], open: false }, ["open"]);
			user.type("32");
			expect(user.store.open).toBe(false);
			user.props.open = true;
			user.settle();
			expect(user.store.activeIndex).toBe(0);
		});

		it("discards the request when a rejected typed open is followed by a controlled open", () => {
			const user = asyncUser({ items: ["32"], open: false, onOpenChange: rejectTypedOpen }, [
				"open",
			]);
			user.type("32");
			user.props.open = true;
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});

		it("keeps a hovered item highlighted when individually rendered items arrive", () => {
			let results: string[] = [];
			const user = createComboboxUser({ autoHighlight: true }, { rendered: () => results });
			user.type("a");
			results = ["a1", "a2", "a3"];
			user.settle();
			user.hover("a3");
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("a3");
		});

		it("highlights the first result when typing filters out individually rendered items", () => {
			const fruits = ["apple", "banana", "blackberry", "blueberry"];
			const user = createComboboxUser(
				{ autoHighlight: true },
				{ rendered: (store) => fruits.filter((fruit) => fruit.includes(store.inputText)) },
			);
			user.type("b");
			user.key("ArrowDown");
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("blackberry");
			user.type("l");
			expect(user.store.candidates).toEqual(["blackberry", "blueberry"]);
			expect(user.store.activeIndex).toBe(0);
		});

		it("discards the request when an ignored typed open is followed by another open", () => {
			const onOpenChange = vi.fn();
			const user = asyncUser({ items: ["32"], open: false, onOpenChange }, ["open"]);
			user.type("32");
			user.store.popup.setOpen(true, changeDetails(REASONS.triggerPress), {});
			flushSync();
			expect(onOpenChange).toHaveBeenLastCalledWith(
				true,
				expect.objectContaining({ reason: REASONS.triggerPress }),
			);
			user.props.open = true;
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});

		it.each(["Trigger", "ArrowDown"] as const)(
			"discards the request when a rejected typed open is followed by opening with %s",
			(method) => {
				const user = asyncUser({ items: ["32", "320"], onOpenChange: rejectTypedOpen });
				user.type("32");
				expect(user.store.open).toBe(false);
				if (method === "Trigger") {
					user.store.popup.setOpen(true, changeDetails(REASONS.triggerPress), {});
					user.settle();
				} else {
					user.key("ArrowDown");
				}
				expect(user.store.open).toBe(true);
				expect(user.store.activeIndex).toBe(null);
			},
		);

		it("discards the request when the controlled input is cleared", () => {
			const onValueChange = vi.fn();
			const user = asyncUser({ onValueChange });
			user.type("32");
			user.props.inputValue = "";
			user.settle();
			user.props.items = ["32"];
			user.settle();
			expect(user.store.inputText).toBe("");
			expect(user.store.activeIndex).toBe(null);
			user.enter();
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("discards the request when a controlled close is interrupted", () => {
			const user = asyncUser({ open: true }, ["open"]);
			user.type("32");
			user.animateExit(true);
			user.props.open = false;
			user.props.items = ["32"];
			user.settle();
			user.props.open = true;
			user.settle();
			expect(user.store.inputText).toBe("32");
			expect(user.store.activeIndex).toBe(null);
		});

		it("does not reset keyboard navigation when candidates change", () => {
			const user = asyncUser();
			user.type("32");
			user.props.items = ["32", "320"];
			user.settle();
			user.key("ArrowDown");
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("320");
			user.props.items = ["321", "320"];
			user.settle();
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("320");
		});

		it("discards the request when autoHighlight is disabled", () => {
			const user = asyncUser();
			user.type("32");
			user.props.autoHighlight = false;
			user.settle();
			user.props.autoHighlight = true;
			user.props.items = ["32"];
			user.settle();
			expect(user.store.activeIndex).toBe(null);
		});
	});

	describe("an inline list's first highlight", () => {
		it("does not seed an initial highlight for an unmatched inline value", () => {
			const user = createComboboxUser(
				{ items: ["apple"], inline: true, open: true, defaultValue: "missing" },
				{},
				{ unbound: ["open"] },
			);
			user.settle();
			expect(user.store.selectedIndex).toBe(null);
		});

		it("seeds the initial highlight for a matched inline value", () => {
			const user = createComboboxUser(
				{ items: ["apple"], inline: true, open: true, defaultValue: "apple" },
				{},
				{ unbound: ["open"] },
			);
			user.settle();
			expect(user.store.selectedIndex).toBe(0);
		});

		it("restores the first highlight after an always-highlighted query becomes empty", () => {
			const user = createComboboxUser(
				{ items: ["apple"], defaultOpen: true, autoHighlight: "always" },
				{ autocomplete: true },
			);
			user.settle();
			user.type("z");
			expect(user.store.candidates).toEqual([]);
			user.clear();
			expect(user.store.activeIndex).toBe(0);
		});
	});

	describe("onItemHighlighted", () => {
		it("fires on keyboard navigation", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser({ items: ["a", "b", "c"], onItemHighlighted });
			user.pressOpen();
			user.key("ArrowDown");
			const [value, details] = onItemHighlighted.mock.lastCall ?? [];
			expect(value).toBe("a");
			expect(details.reason).toBe(REASONS.keyboard);
			expect(details.index).toBe(0);
			expect(details.event).toEqual(event("keydown", { key: "ArrowDown" }));
		});

		it("passes the pointer's own events for pointer highlights", () => {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser({ items: ["a", "b", "c"], onItemHighlighted });
			user.pressOpen();
			const move = event("mousemove");
			user.store.listNavigation.itemPointerMove(1, move);
			user.settle();
			expect(onItemHighlighted).toHaveBeenLastCalledWith(
				"b",
				expect.objectContaining({ reason: REASONS.pointer, event: move }),
			);
			const leave = event("pointerleave");
			user.store.listNavigation.itemPointerLeave({ touch: false, intoItem: false }, leave);
			user.settle();
			expect(onItemHighlighted).toHaveBeenLastCalledWith(
				undefined,
				expect.objectContaining({ reason: REASONS.pointer, event: leave }),
			);
		});

		/** A combobox whose first item the keyboard highlighted. */
		function highlightedByKey() {
			const onItemHighlighted = vi.fn();
			const user = createComboboxUser({ items: ["apple", "apricot", "banana"], onItemHighlighted });
			user.pressOpen();
			user.key("ArrowDown");
			expect(onItemHighlighted).toHaveBeenLastCalledWith("apple", expect.anything());
			return { user, onItemHighlighted };
		}

		it("reports a pointer highlight after keyboard navigation", () => {
			const { user, onItemHighlighted } = highlightedByKey();
			user.hover("banana");
			expect(heard(onItemHighlighted).at(-1)).toEqual(["banana", REASONS.pointer, 2]);
		});

		it("reports no keyboard reason when typing clears the highlight", () => {
			const { user, onItemHighlighted } = highlightedByKey();
			user.type("a");
			expect(heard(onItemHighlighted).at(-1)).toEqual([undefined, REASONS.none, -1]);
		});

		it("reports no keyboard reason when the clear button clears the highlight", () => {
			const { user, onItemHighlighted } = highlightedByKey();
			const clear = new ComboboxClearStore(() => ({ disabled: false }), {
				combobox: user.store,
				scheduler: user.platform.scheduler,
			});
			clear.press(event("click"));
			user.settle();
			const details = onItemHighlighted.mock.lastCall?.[1];
			expect(onItemHighlighted.mock.lastCall?.[0]).toBe(undefined);
			expect(details.reason).toBe(REASONS.none);
			expect(details.event.type).toBe("click");
		});
	});

	describe("clearing the query", () => {
		it("returns the highlight to the selected item without the items prop", () => {
			const user = createComboboxUser(
				{ defaultValue: "cherry" },
				{ insidePopup: true, rendered: () => ["apple", "banana", "cherry"] },
			);
			user.pressOpen();
			user.type("ap");
			user.clear();
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("cherry");
		});

		it("restores an array-valued single selection when the query is cleared", () => {
			// An Array subclass, so the `$state` props don't proxy the pairs.
			class Pair extends Array<number> {}
			const items = [Pair.of(1, 2), Pair.of(3, 4), Pair.of(5, 6)];
			const label = (item: unknown) => (item as number[]).join("-");
			const user = createComboboxUser(
				{ items, defaultValue: items[1], itemToStringLabel: label },
				{ insidePopup: true },
			);
			user.pressOpen();
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe(items[1]);
			user.type("1");
			expect(user.store.candidates).toEqual([items[0]]);
			user.clear();
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe(items[1]);
		});

		it("does not highlight anything when there is no selected item", () => {
			const user = createComboboxUser({ items: ["apple", "banana", "cherry"] });
			user.pressOpen();
			user.type("ap");
			user.clear();
			expect(user.store.candidates).toHaveLength(3);
			expect(user.store.activeIndex).toBe(null);
		});
	});

	it.each([
		{ name: "statically rendered", withFilteredItems: false },
		{ name: "filteredItems", withFilteredItems: true },
	])(
		"highlights a newly registered $name option for a controlled selection",
		({ withFilteredItems }) => {
			const onValueChange = vi.fn();
			let labels = ["A", "B"];
			const user = createComboboxUser(
				{
					open: true,
					value: "A",
					inputValue: "",
					onValueChange,
					filteredItems: withFilteredItems ? labels : undefined,
				},
				{ rendered: () => labels },
				{ unbound: ["open", "value", "inputValue"] },
			);
			user.settle();
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("A");
			user.key("ArrowDown");
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("B");

			user.props.value = "C";
			user.settle();
			labels = ["A", "B", "C"];
			if (withFilteredItems) {
				user.props.filteredItems = labels;
			}
			user.settle();
			expect(user.store.isSelected("C")).toBe(true);
			expect(user.store.candidates[user.store.activeIndex ?? -1]).toBe("C");
			user.enter();
			expect(onValueChange.mock.lastCall?.[0]).toBe("C");
		},
	);
});
