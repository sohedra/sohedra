// ComboboxStore in Node without a DOM. As Autocomplete.Root builds it: the input value, inline
// completion, the filter and query, and the value changes it reports. As Combobox.Root builds it:
// the parts' states, the trigger press, a form reset, and closing from outside the parts.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	createChangeEventDetails,
	createGenericEventDetails,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { element, event as standIn } from "../../kit/kit-stand-ins.js";

const event = { type: "input" } as unknown as Event;
const change = () => createChangeEventDetails(REASONS.inputChange, event) as never;
const highlight = (reason: "keyboard" | "pointer" | "none") =>
	createGenericEventDetails(reason, event, { index: 0 }) as never;

describe("ComboboxStore", () => {
	describe("as Autocomplete.Root builds it", () => {
		it("starts from defaultValue, else an empty input", () => {
			expect(createAutocomplete().store.inputValue).toBe("");
			expect(createAutocomplete({ defaultValue: "al" }).store.inputValue).toBe("al");
		});

		it("reads a controlled null value as an empty input and query", () => {
			const { store } = createAutocomplete({ value: null });
			expect(store.controlled).toBe(true);
			expect(store.inputValue).toBe("");
			expect(store.query).toBe("");
		});

		// Changed at the pin (#6376): the typed query filters in every mode that filters.
		it("filters only in list and both modes, by the typed query in both", () => {
			const filter = () => true;
			const { props, store } = createAutocomplete({ filter, defaultValue: " al " });
			expect(store.filter).toBe(filter);
			expect(store.filterQuery).toBe("al");
			props.mode = "both";
			expect(store.filter).toBe(filter);
			expect(store.filterQuery).toBe("al");
			props.mode = "inline";
			expect(store.filter).toBe(null);
			props.mode = "none";
			expect(store.filter).toBe(null);
			expect(store.filterQuery).toBe("al");
		});

		it("shows a keyboard highlight's label in inline and both modes, not a pointer's", () => {
			const onItemHighlighted = vi.fn();
			const { props, store } = createAutocomplete({
				mode: "both",
				defaultValue: "a",
				onItemHighlighted,
			});
			store.setIndices({ activeIndex: 0, input: "keyboard" });
			store.itemHighlighted({ label: "apple" }, highlight("keyboard"));
			expect(store.inputValue).toBe("apple");
			store.setIndices({ activeIndex: 1, input: "pointer" });
			store.itemHighlighted("banana", highlight("pointer"));
			expect(store.inputValue).toBe("apple");
			expect(onItemHighlighted).toHaveBeenCalledTimes(2);
			store.setIndices({ activeIndex: null });
			store.itemHighlighted(undefined, highlight("none"));
			expect(store.inputValue).toBe("a");

			props.mode = "list";
			store.itemHighlighted("apple", highlight("keyboard"));
			expect(store.inputValue).toBe("a");
		});

		it("labels an object highlight with itemToStringValue", () => {
			const { store } = createAutocomplete({
				mode: "inline",
				itemToStringValue: (item: unknown) => (item as { name: string }).name,
			});
			store.itemHighlighted({ name: "Canada" }, highlight("none"));
			expect(store.inputValue).toBe("Canada");
		});

		it("drops the completion when readOnly turns on, and doesn't bring it back", () => {
			const { props, store } = createAutocomplete({ mode: "both", defaultValue: "a" });
			store.itemHighlighted("alpha", highlight("keyboard"));
			expect(store.inputValue).toBe("alpha");
			props.readOnly = true;
			flushSync();
			expect(store.inputValue).toBe("a");
			props.readOnly = false;
			flushSync();
			expect(store.inputValue).toBe("a");
		});

		it("drops the completion when the owner sets a new value", () => {
			const { props, store } = createAutocomplete({ mode: "both", value: "a" });
			store.itemHighlighted("apple", highlight("keyboard"));
			expect(store.inputValue).toBe("apple");
			props.value = "ba";
			flushSync();
			expect(store.inputValue).toBe("ba");
		});

		it("stays uncontrolled after writing its own value to the unbound prop", () => {
			const { props, store } = createAutocomplete({ mode: "both" });
			store.valueChange("a", change());
			expect(props.value).toBe("a");
			expect(store.controlled).toBe(false);
			store.itemHighlighted("apple", highlight("none"));
			flushSync();
			expect(store.inputValue).toBe("apple");
		});

		it("becomes controlled when an owner whose value starts undefined writes it", () => {
			const owned = createAutocomplete({ mode: "both" });
			owned.props.onValueChange = (value: string) => {
				owned.props.value = value.toUpperCase();
			};
			owned.store.valueChange("a", change());
			expect(owned.store.controlled).toBe(true);
			expect(owned.store.inputValue).toBe("A");

			const later = createAutocomplete({ mode: "both" });
			later.store.valueChange("a", change());
			expect(later.store.controlled).toBe(false);
			later.props.value = "ba";
			expect(later.store.controlled).toBe(true);
			later.props.value = undefined;
			expect(later.store.controlled).toBe(false);
		});

		it("drops a completion reported in the same update as a controlled value change", () => {
			const { props, store } = createAutocomplete({ mode: "both", value: "" });
			props.value = "a";
			store.itemHighlighted("apple", highlight("none"));
			flushSync();
			expect(store.inputValue).toBe("a");
		});

		it("keeps an uncontrolled value change even when onValueChange cancels it", () => {
			const onValueChange = vi.fn((_value: string, details: { cancel: () => void }) =>
				details.cancel(),
			);
			const { store } = createAutocomplete({ onValueChange });
			store.valueChange("al", change());
			expect(onValueChange).toHaveBeenCalledWith("al", expect.anything());
			expect(store.inputValue).toBe("al");
		});

		it("writes a bound value after onValueChange unless it cancels", () => {
			let cancel = true;
			const { props, store } = createAutocomplete({
				value: "",
				onValueChange: (_value: string, details: { cancel: () => void }) => {
					if (cancel) {
						details.cancel();
					}
				},
			});
			store.valueChange("al", change());
			expect(props.value).toBe("");
			cancel = false;
			store.valueChange("al", change());
			expect(props.value).toBe("al");
			expect(store.inputValue).toBe("al");
		});

		it("assigns a value without onValueChange and ends the completion", () => {
			const onValueChange = vi.fn();
			const { store } = createAutocomplete({ mode: "inline", onValueChange });
			store.itemHighlighted("apple", highlight("keyboard"));
			store.assign("reset");
			expect(store.inputValue).toBe("reset");
			expect(onValueChange).not.toHaveBeenCalled();
		});
	});

	// Every keystroke and press on the input asks to open; an open popup notifies nothing.
	it("ignores a request to open an open popup before anything is notified", () => {
		const onOpenChange = vi.fn();
		const { store } = createCombobox({ onOpenChange });
		const opened = vi.fn();
		store.popup.events.on("openchange", opened);

		store.popup.setOpen(true, createChangeEventDetails(REASONS.inputChange, event));
		flushSync();
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(opened).toHaveBeenCalledTimes(1);

		store.popup.setOpen(true, createChangeEventDetails(REASONS.inputChange, event));
		store.popup.setOpen(true, createChangeEventDetails(REASONS.inputPress, event));
		flushSync();
		expect(onOpenChange).toHaveBeenCalledTimes(1);
		expect(opened).toHaveBeenCalledTimes(1);
	});
});

describe("ComboboxStore as Combobox.Root builds it", () => {
	function open(store: ReturnType<typeof createCombobox>["store"]) {
		store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
		flushSync();
	}

	it("shows a placeholder in the input group until a value is selected", () => {
		const { store, props } = createCombobox({ items: ["a"], readOnly: true });
		expect(store.inputGroupState).toMatchObject({
			open: false,
			disabled: false,
			readOnly: true,
			listEmpty: false,
			placeholder: true,
		});
		props.value = "a";
		flushSync();
		expect(store.inputGroupState.placeholder).toBe(false);
		expect(createAutocomplete().store.inputGroupState.placeholder).toBe(false);
	});

	it("gives an input inside the popup no field state of its own", () => {
		const { store } = createCombobox({ items: [], required: true });
		open(store);
		expect(store.inputState({ disabled: true, insidePopup: true })).toMatchObject({
			open: true,
			disabled: true,
			required: true,
			listEmpty: true,
		});
		expect(store.listState).toEqual({ empty: true });
	});

	it("names its completion `list` in a combobox, and the mode in an autocomplete", () => {
		expect(createCombobox().store.ariaAutocomplete).toBe("list");
		expect(createAutocomplete({ mode: "both" }).store.ariaAutocomplete).toBe("both");
	});

	it("anchors the positioner to the input group, the input, or the trigger", () => {
		const { store } = createCombobox();
		const trigger = element("trigger");
		const input = element("input");
		const group = element("group");
		store.elements.setTrigger(trigger);
		flushSync();
		expect(store.positionerAnchor).toBe(trigger);
		expect(store.focusElement).toBe(trigger);
		store.elements.setInput(input, false);
		flushSync();
		expect(store.positionerAnchor).toBe(input);
		expect(store.focusElement).toBe(input);
		store.elements.setInputGroup(group);
		flushSync();
		expect(store.positionerAnchor).toBe(group);
	});

	it("mounts the portal for force-mounted items, and a modal's backdrop while mounted", () => {
		const { store } = createCombobox({ modal: true });
		expect(store.portalMounted).toBe(false);
		store.forceMount();
		flushSync();
		expect(store.portalMounted).toBe(true);
		expect(store.internalBackdropMounted).toBe(false);
		open(store);
		expect(store.internalBackdropMounted).toBe(true);
	});

	it("toggles on a trigger press, and knows the highlighted index", () => {
		const { store } = createCombobox({ items: ["a", "b"] });
		expect(store.pressOpen()).toBe(true);
		open(store);
		expect(store.pressOpen()).toBe(false);
		store.setIndices({ activeIndex: 1, input: "keyboard" });
		flushSync();
		expect(store.isActive(1)).toBe(true);
		expect(store.isActive(-1)).toBe(false);
	});

	it("skips the close's transitions after a key press selected an item", () => {
		const { store } = createCombobox(
			{ items: ["a"] },
			{ platformView: { keyboardClick: () => true } },
		);
		open(store);
		store.selectItem("a", standIn("click"), null);
		flushSync();
		expect(store.instant).toBe("click");
	});

	it("returns to its default value on a form reset, without onValueChange", () => {
		const onValueChange = vi.fn();
		const { store } = createCombobox({ items: ["a", "b"], defaultValue: "a", onValueChange });
		open(store);
		store.selectItem("b", standIn("click"), null);
		flushSync();
		onValueChange.mockClear();
		store.reset();
		flushSync();
		expect(store.value).toBe("a");
		expect(onValueChange).not.toHaveBeenCalled();
		const autocomplete = createAutocomplete({ defaultValue: "al" }).store;
		autocomplete.valueChange("alp", change());
		autocomplete.reset();
		flushSync();
		expect(autocomplete.inputValue).toBe("al");
	});

	it("cancels the opening when the trigger press is released outside, input inside the popup", () => {
		const onOpenChange = vi.fn();
		const { store } = createCombobox({ items: ["a"], onOpenChange });
		open(store);
		expect(store.triggerReleased(standIn("mouseup"), { outside: false })).toBe(false);
		expect(store.triggerReleased(standIn("mouseup"), { outside: true })).toBe(true);
		expect(onOpenChange).toHaveBeenLastCalledWith(
			false,
			expect.objectContaining({ reason: REASONS.cancelOpen }),
		);
		store.elements.setInput(element("input"), false);
		open(store);
		expect(store.triggerReleased(standIn("mouseup"), { outside: true })).toBe(false);
	});

	it("closes from outside the parts with the Root's close action", () => {
		const onOpenChange = vi.fn();
		const { store } = createCombobox({ items: ["a"], onOpenChange });
		store.close(standIn("click"));
		expect(onOpenChange).not.toHaveBeenCalled();
		open(store);
		store.close(standIn("click"));
		flushSync();
		expect(store.open).toBe(false);
		expect(onOpenChange).toHaveBeenLastCalledWith(
			false,
			expect.objectContaining({ reason: REASONS.imperativeAction }),
		);
	});
});
