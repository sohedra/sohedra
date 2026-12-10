// MenuRadioGroupStore: the value its radio items select, controlled or not, and its disabled
// state.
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

describe("MenuRadioGroupStore", () => {
	it("selects its default value, and its state follows `disabled`", () => {
		const { group, props } = setup({ defaultValue: "b" });
		expect(group.value).toBe("b");
		expect(group.state).toEqual({ disabled: false });
		props.disabled = true;
		expect(group.state).toEqual({ disabled: true });
	});

	it("selects a value, reports it and writes the binding", () => {
		const { group, binding, onValueChange } = setup();
		const details = press();
		expect(group.select("a", details)).toBe(true);
		expect(binding.value).toBe("a");
		expect(onValueChange).toHaveBeenCalledExactlyOnceWith("a", details);
	});

	it("keeps its value when the app cancels the change", () => {
		const { group, onValueChange } = setup({ defaultValue: "a" });
		onValueChange.mockImplementation((_value, details) => details.cancel());
		expect(group.select("b", press())).toBe(false);
		expect(group.value).toBe("a");
	});
});
