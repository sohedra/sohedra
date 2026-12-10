// MenuRadioItemStore: whether its value is its group's, what a press on it selects, and its
// disabled state, its own or its group's.
import { describe, expect, it, vi } from "vitest";

import { MenuRadioGroupStore, MenuRadioItemStore } from "../../../src/components/menu/index.js";
import {
	bound,
	type PlatformTypes,
	createChangeEventDetails,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { createOrderedMenu } from "../../kit/kit-menu.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

// A press on the item, as its part reports it.
function press() {
	return createChangeEventDetails(REASONS.itemPress, event("click"), undefined, {
		preventUnmountOnClose() {},
	});
}

function setup(initial: { value?: string; defaultValue?: string } = {}) {
	const menu = createOrderedMenu({ defaultOpen: true });
	const onValueChange = vi.fn();
	const props = $state({ defaultValue: initial.defaultValue, onValueChange, disabled: false });
	const binding = $state({ value: initial.value });
	const group = new MenuRadioGroupStore<PlatformTypes, string>(() => props, {
		value: bound(
			() => binding.value,
			(next) => (binding.value = next),
		),
		labelId: "label",
		filter: null,
	});
	function item(value: string) {
		const itemProps = $state({ value, disabled: false, closeOnClick: false });
		const store = new MenuRadioItemStore(() => itemProps, {
			menu: menu.store,
			contextMenu: null,
			group,
		});
		return { store, props: itemProps };
	}
	return { group, props, binding, onValueChange, a: item("a"), b: item("b") };
}

describe("MenuRadioItemStore", () => {
	it("is checked while its value is the group's", () => {
		const { a, b } = setup({ value: "a" });
		expect(a.store.checked).toBe(true);
		expect(b.store.checked).toBe(false);
		expect(a.store.state).toEqual({ disabled: false, highlighted: false, checked: true });
		expect(a.store.indicatorState({ transitionStatus: undefined })).toEqual({
			disabled: false,
			highlighted: false,
			checked: true,
			transitionStatus: undefined,
		});
	});

	it("selects its value on a press", () => {
		const { a, b, group } = setup({ defaultValue: "a" });
		expect(b.store.select(press())).toBe(true);
		expect(group.value).toBe("b");
		expect(a.store.checked).toBe(false);
		expect(b.store.checked).toBe(true);
	});

	it("is disabled by its own prop or its group's, and then selects nothing", () => {
		const { a, b, props, group } = setup();
		a.props.disabled = true;
		expect(a.store.item.disabled).toBe(true);
		expect(a.store.select(press())).toBe(false);
		props.disabled = true;
		expect(b.store.item.disabled).toBe(true);
		expect(b.store.select(press())).toBe(false);
		expect(group.value).toBeUndefined();
	});
});
