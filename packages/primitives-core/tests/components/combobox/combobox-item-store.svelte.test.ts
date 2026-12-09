// ComboboxItemStore: the item's state from its combobox, its press, which selects its value (and
// submits the form with submitOnItemClick) unless the item or combobox refuses changes, a drag
// released on it, and the index it registers at.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxItemStore } from "../../../src/components/combobox/index.js";
import { REASONS } from "../../../src/foundation/kernel/index.js";
import { createAutocomplete, createCombobox } from "../../kit/kit-combobox.svelte.js";
import { changeDetails } from "../../kit/kit-details.js";
import { itemFacts } from "../../kit/kit-list.js";
import { element, event } from "../../kit/kit-stand-ins.js";

function setup(rootProps: Record<string, unknown> = {}, value: unknown = "a") {
	const { store, props } = createCombobox(rootProps);
	const itemProps = $state({ value, disabled: false, index: undefined });
	const item = new ComboboxItemStore(() => itemProps, { combobox: store, press: store.itemPress });
	flushSync();
	return { item, itemProps, store, props };
}

describe("ComboboxItemStore", () => {
	it("is disabled by its own prop or by its combobox", () => {
		const { item, itemProps, props } = setup();
		expect(item.state.disabled).toBe(false);
		itemProps.disabled = true;
		expect(item.state.disabled).toBe(true);
		itemProps.disabled = false;
		props.disabled = true;
		expect(item.state.disabled).toBe(true);
	});

	it("is selected while the combobox's value is its value", () => {
		const { item, props } = setup({ defaultValue: "a" });
		expect(item.state.selected).toBe(true);
		props.value = "b";
		expect(item.state.selected).toBe(false);
	});

	it("is never selected in an autocomplete, which has no selection", () => {
		const { store } = createAutocomplete({ defaultValue: "a" });
		const item = new ComboboxItemStore(() => ({ value: "a", disabled: false, index: undefined }), {
			combobox: store,
			press: store.itemPress,
		});
		expect(item.selectable).toBe(false);
		expect(item.state.selected).toBe(false);
	});

	it("selects its value when pressed", () => {
		const onValueChange = vi.fn();
		const { item, props } = setup({ onValueChange });
		expect(item.press(event("click"), null)).toBe(true);
		flushSync();
		expect(props.value).toBe("a");
		expect(onValueChange).toHaveBeenCalledWith(
			"a",
			expect.objectContaining({ reason: "item-press" }),
		);
	});

	it.each([
		["disabled", { disabled: true }, {}],
		["read-only", {}, { readOnly: true }],
	])("refuses a press while %s", (_name, own, rootProps) => {
		const onValueChange = vi.fn();
		const { item, itemProps } = setup({ onValueChange, ...rootProps });
		Object.assign(itemProps, own);
		expect(item.press(event("click"), null)).toBe(false);
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("submits the form after selecting with submitOnItemClick", () => {
		const { item, store, props } = setup({ submitOnItemClick: true });
		const submitForm = vi.spyOn(store, "submitForm");
		item.press(event("click"), null);
		expect(props.value).toBe("a");
		expect(submitForm).toHaveBeenCalledTimes(1);
	});

	describe("a drag released on the item", () => {
		// The item "a", registered and highlighted in the open list.
		function highlighted() {
			const setup_ = setup({ items: ["a", "b"] });
			const { item, store } = setup_;
			const own = element("a");
			item.entry.register(own, () => itemFacts({ label: "a" }));
			store.steps.requestOpen(true, changeDetails(REASONS.triggerPress));
			flushSync();
			store.setIndices({ activeIndex: item.index, input: "pointer" });
			flushSync();
			return { ...setup_, own };
		}

		it("selects the highlighted item when the press began elsewhere", () => {
			const { item, store, props } = highlighted();
			expect(item.highlighted).toBe(true);
			store.itemPress.pressStarted(element("trigger"));
			expect(item.released(event("mouseup"), { primary: true })).toBe(true);
			flushSync();
			expect(props.value).toBe("a");
		});

		it("leaves a press that began on the item to its click", () => {
			const { item, props } = highlighted();
			item.pressStarted();
			expect(item.released(event("mouseup"), { primary: true })).toBe(false);
			expect(props.value).toBe(null);
		});

		it("ignores a release of another button", () => {
			const { item } = highlighted();
			expect(item.released(event("mouseup"), { primary: false })).toBe(false);
		});
	});

	it("registers at its index prop, and at its place among a virtualized list's values", () => {
		const { store } = createCombobox({ items: ["a", "b", "c"], virtualized: true });
		const fixed = new ComboboxItemStore(() => ({ value: "c", disabled: false, index: undefined }), {
			combobox: store,
			press: store.itemPress,
		});
		const own = new ComboboxItemStore(() => ({ value: "a", disabled: false, index: 1 }), {
			combobox: store,
			press: store.itemPress,
		});
		fixed.entry.register(element("c"), () => itemFacts({ label: "c" }));
		own.entry.register(element("a"), () => itemFacts({ label: "a" }));
		flushSync();
		expect(fixed.index).toBe(2);
		expect(own.index).toBe(1);
	});
});
