// MenuCheckboxItemStore: its checked value, controlled or not, a press that toggles it unless
// disabled or canceled, and the state its indicator reads.
import { describe, expect, it, vi } from "vitest";

import { MenuCheckboxItemStore } from "../../../src/components/menu/index.js";
import { bound, createChangeEventDetails, REASONS } from "../../../src/foundation/kernel/index.js";
import { createOrderedMenu } from "../../kit/kit-menu.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

// A press on the item, as its part reports it.
function press() {
	return createChangeEventDetails(REASONS.itemPress, event("click"), undefined, {
		preventUnmountOnClose() {},
	});
}

function setup(initial: { checked?: boolean; defaultChecked?: boolean } = {}) {
	const menu = createOrderedMenu({ defaultOpen: true });
	const onCheckedChange = vi.fn();
	const props = $state({
		disabled: false,
		closeOnClick: false,
		defaultChecked: initial.defaultChecked,
		onCheckedChange,
	});
	const binding = $state({ checked: initial.checked });
	const store = new MenuCheckboxItemStore(() => props, {
		checked: bound(
			() => binding.checked,
			(next) => (binding.checked = next),
		),
		menu: menu.store,
		contextMenu: null,
	});
	return { menu, props, binding, store, onCheckedChange };
}

describe("MenuCheckboxItemStore", () => {
	it("starts at defaultChecked, else unchecked", () => {
		expect(setup().store.checked).toBe(false);
		expect(setup({ defaultChecked: true }).store.checked).toBe(true);
	});

	it("toggles on a press and reports the change", () => {
		const { store, onCheckedChange } = setup();
		const details = press();
		expect(store.toggle(details)).toBe(true);
		expect(store.checked).toBe(true);
		expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true, details);
		expect(store.state).toEqual({ disabled: false, highlighted: false, checked: true });
	});

	it("follows the bound `checked` and writes it back", () => {
		const { store, binding } = setup({ checked: true });
		expect(store.checked).toBe(true);
		store.toggle(press());
		expect(binding.checked).toBe(false);
	});

	it("stays as it is when the app cancels the change", () => {
		const { store, onCheckedChange } = setup();
		onCheckedChange.mockImplementation((_checked, details) => details.cancel());
		expect(store.toggle(press())).toBe(false);
		expect(store.checked).toBe(false);
	});

	it("ignores a press while disabled", () => {
		const { store, props, onCheckedChange } = setup();
		props.disabled = true;
		expect(store.toggle(press())).toBe(false);
		expect(onCheckedChange).not.toHaveBeenCalled();
		expect(store.state.disabled).toBe(true);
	});

	it("gives its indicator the item's state and its transition", () => {
		const { store } = setup({ defaultChecked: true });
		expect(store.indicatorState({ transitionStatus: "starting" })).toEqual({
			disabled: false,
			highlighted: false,
			checked: true,
			transitionStatus: "starting",
		});
	});
});
