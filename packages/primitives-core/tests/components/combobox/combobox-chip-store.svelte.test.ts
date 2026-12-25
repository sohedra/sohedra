// ComboboxChipStore: a chip's place among the chips, its state, and its removal (by its remove
// button or a key), which keeps the other values unless the combobox refuses changes.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { ComboboxChipStore } from "../../../src/components/combobox/index.js";
import { OrderedItems } from "../../../src/foundation/collection/index.js";
import type { PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { createCombobox } from "../../kit/kit-combobox.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";
import { event } from "../../kit/kit-stand-ins.js";

/** A multiple combobox with the values `a`, `b`, `c`, and a chip for each, in order. */
function setup(rootProps: Record<string, unknown> = {}) {
	const onValueChange = vi.fn();
	const { store, props } = createCombobox({
		multiple: true,
		defaultValue: ["a", "b", "c"],
		onValueChange,
		...rootProps,
	});
	const collection = new OrderedItems<PlatformTypes>({ order: createFakePlatform().order });
	const chips = ["a", "b", "c"].map(
		() => new ComboboxChipStore({ combobox: store, chips: { collection } }),
	);
	flushSync();
	return { store, props, chips, onValueChange };
}

describe("ComboboxChipStore", () => {
	it("takes its index among the chips from render order", () => {
		const { chips } = setup();
		expect(chips.map((chip) => chip.index)).toEqual([0, 1, 2]);
	});

	it("is disabled with its combobox, and refuses changes while read-only", () => {
		const { chips, props } = setup();
		expect(chips[0]!.state).toEqual({ disabled: false, readOnly: false });
		props.readOnly = true;
		expect(chips[0]!.state).toEqual({ disabled: false, readOnly: true });
		expect(chips[0]!.interactive).toBe(false);
		props.readOnly = false;
		props.disabled = true;
		expect(chips[0]!.state).toEqual({ disabled: true, readOnly: false });
	});

	it("removes its value when its remove button is pressed", () => {
		const { chips, props, onValueChange } = setup();
		const details = chips[1]!.remove(event("click"));
		flushSync();
		expect(details.reason).toBe("chip-remove-press");
		expect(props.value).toEqual(["a", "c"]);
		expect(onValueChange).toHaveBeenCalledWith(["a", "c"], details);
	});

	it("removes its value by key and names the chip focus moves to", () => {
		const { chips, props } = setup();
		expect(chips[2]!.removeByKey(event("keydown"))).toBe(1);
		flushSync();
		expect(props.value).toEqual(["a", "b"]);
	});

	it("keeps its value and focus on a key while read-only", () => {
		const { chips, props } = setup({ readOnly: true });
		expect(chips[1]!.removeByKey(event("keydown"))).toBe(1);
		expect(props.value).toEqual(["a", "b", "c"]);
	});

	it("disables its remove button with the chip or the button's own prop", () => {
		const { chips, props } = setup();
		expect(chips[0]!.removeDisabled(false)).toBe(false);
		expect(chips[0]!.removeDisabled(true)).toBe(true);
		props.readOnly = true;
		expect(chips[0]!.removeDisabled(false)).toBe(false);
		expect(chips[0]!.removeInteractive(false)).toBe(false);
	});
});
