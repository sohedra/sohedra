// ToggleGroupStore: its defaults, what counts as a given value, one pressed toggle or several,
// onValueChange and its cancel, its toolbar; and a toggle in the group: pressed by the group's
// value, a press asking the group after its own callback, disabled with the group.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	ToggleGroupStore,
	type ToggleGroupStoreProps,
	type ToggleGroupToolbarView,
} from "../../../src/components/toggle-group/index.js";
import { ToggleStore } from "../../../src/components/toggle/index.js";
import { bound } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, type FakeTypes } from "../../kit/kit-fake-platform.js";

type Props = ToggleGroupStoreProps<FakeTypes, string>;
/** The props the store reads, and the `value` binding, in one writable object. */
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & {
	value: readonly string[] | undefined;
};

/** The store as ToggleGroup builds it, in `toolbar` when given. */
function setup(initial: Partial<MutableProps> = {}, toolbar: ToggleGroupToolbarView | null = null) {
	const props = $state<MutableProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		disabled: undefined,
		orientation: undefined,
		loopFocus: undefined,
		multiple: undefined,
		rtl: false,
		...initial,
	});
	const platform = createFakePlatform({ order: { compare: () => 0 } });
	const store = new ToggleGroupStore<FakeTypes, string>(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		toolbar,
		toolbarGroup: null,
		order: platform.order,
	});
	root(() => store.connect());
	return { store, props };
}

/** A toggle with `value` in `group`, as Toggle builds it there. */
function toggle(group: ToggleGroupStore<FakeTypes, string>, value: string | undefined) {
	const props = $state({
		pressed: undefined as boolean | undefined,
		defaultPressed: undefined,
		onPressedChange: vi.fn(),
		disabled: undefined as boolean | undefined,
		value,
	});
	const store = new ToggleStore<FakeTypes>(() => props, {
		pressed: bound(
			() => props.pressed,
			(next) => (props.pressed = next),
		),
		group,
		roving: null,
		fallbackValue: "generated",
	});
	return { store, props };
}

describe("ToggleGroupStore", () => {
	it("applies the defaults", () => {
		const { store } = setup();
		expect(store.value).toEqual([]);
		expect(store.state).toEqual({ disabled: false, multiple: false, orientation: "horizontal" });
		expect(store.isValueInitialized).toBe(false);
		expect(store.roving).not.toBe(null);
	});

	it("counts a value given at init or a defaultValue as initialized", () => {
		expect(setup({ value: [] }).store.isValueInitialized).toBe(true);
		expect(setup({ defaultValue: [] }).store.isValueInitialized).toBe(true);
	});

	it("replaces the pressed value with one toggle, or adds and removes with several", () => {
		const { store, props } = setup({ defaultValue: ["one"] });
		expect(store.isValueInitialized).toBe(true);
		store.setGroupValue("two", true, details());
		expect(store.value).toEqual(["two"]);
		store.setGroupValue("two", false, details());
		expect(store.value).toEqual([]);

		props.multiple = true;
		store.setGroupValue("one", true, details());
		store.setGroupValue("two", true, details());
		expect(store.value).toEqual(["one", "two"]);
		store.setGroupValue("one", false, details());
		expect(store.value).toEqual(["two"]);
	});

	it("calls onValueChange first and keeps the value when it cancels", () => {
		const onValueChange = vi.fn((_value: string[], eventDetails: { cancel(): void }) =>
			eventDetails.cancel(),
		);
		const { store } = setup({ onValueChange });
		expect(store.setGroupValue("one", true, details())).toBe(false);
		expect(onValueChange).toHaveBeenCalledWith(["one"], expect.anything());
		expect(store.value).toEqual([]);
	});

	it("is disabled by its toolbar, and leaves the roving focus to it", () => {
		const toolbar = $state({ disabled: true });
		const { store } = setup({}, toolbar);
		expect(store.disabled).toBe(true);
		expect(store.roving).toBe(null);
		toolbar.disabled = false;
		expect(store.disabled).toBe(false);
	});

	describe("a toggle in the group", () => {
		it("is pressed while the group's value holds its value, or its generated one", () => {
			const { store } = setup({ defaultValue: ["one", "generated"] });
			expect(toggle(store, "one").store.pressed).toBe(true);
			expect(toggle(store, "two").store.pressed).toBe(false);
			expect(toggle(store, "").store.pressed).toBe(true);
			expect(toggle(store, undefined).store.pressed).toBe(true);
		});

		it("asks the group on a press, after its own callback", () => {
			const { store } = setup();
			const one = toggle(store, "one");
			expect(one.store.toggle(details())).toBe(true);
			expect(one.props.onPressedChange).toHaveBeenCalledWith(true, expect.anything());
			expect(store.value).toEqual(["one"]);
			expect(one.store.pressed).toBe(true);
		});

		it("leaves the group alone when its own callback cancels", () => {
			const onValueChange = vi.fn();
			const { store } = setup({ onValueChange });
			const one = toggle(store, "one");
			one.props.onPressedChange.mockImplementation((_pressed, eventDetails) =>
				eventDetails.cancel(),
			);
			expect(one.store.toggle(details())).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(store.value).toEqual([]);
		});

		it("is disabled with its group, and registers as not focusable when disabled", () => {
			const { store, props } = setup();
			const one = toggle(store, "one");
			expect(one.store.metadata).toEqual({ disabled: false, focusableWhenDisabled: false });
			props.disabled = true;
			expect(one.store.disabled).toBe(true);
			expect(one.store.metadata).toEqual({ disabled: true, focusableWhenDisabled: false });
		});

		it("gives up the tab stop as it is disabled", () => {
			const { store } = setup();
			const roving = store.roving!;
			root(() => roving.connect());
			const facts = () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "" });
			const owners = [roving.collection.createOwner(), roving.collection.createOwner()];
			const elements = [{ order: 0 }, { order: 1 }];
			const register = (index: number, disabled: boolean) =>
				roving.collection.register(
					elements[index]!,
					{ metadata: { disabled, focusableWhenDisabled: false }, facts },
					owners[index]!,
				);
			register(0, false);
			register(1, false);
			flushSync();
			roving.highlight(1);
			register(1, true);
			flushSync();
			expect(roving.highlightedIndex).toBe(0);
		});
	});
});
