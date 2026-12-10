// ToggleStore outside a group: its defaults and binding, a press and its refusals, and a controlled
// pressed prop; in a group: a press refused by a disabled group, the warning without a value, and
// its place in the group's roving tab stop.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	type ToggleGroupView,
	ToggleStore,
	type ToggleStoreProps,
} from "../../../src/components/toggle/index.js";
import {
	type CompositeItemMetadata,
	RovingFocus,
} from "../../../src/foundation/composite/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

/** Toggle's props as `$state`, the way the component exposes them, with the binding. */
type Props = ToggleStoreProps<PlatformTypes> & { pressed: boolean | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

/** The store as Toggle builds it, in `group` when given. */
function setup(
	initial: Partial<MutableProps> = {},
	group: ToggleGroupView<PlatformTypes> | null = null,
) {
	const props = $state<MutableProps>({
		pressed: undefined,
		defaultPressed: undefined,
		onPressedChange: undefined,
		disabled: undefined,
		value: undefined,
		...initial,
	});
	const store = new ToggleStore(() => props, {
		pressed: bound(
			() => props.pressed,
			(next) => (props.pressed = next),
		),
		group,
		roving: null,
		fallbackValue: "sohedra-generated",
	});
	return { store, props };
}

describe("ToggleStore", () => {
	it("applies the defaults", () => {
		const { store } = setup();
		expect(store.pressed).toBe(false);
		expect(store.state).toEqual({ disabled: false, pressed: false });
	});

	it("starts from defaultPressed and writes it to an unset binding", () => {
		const { store, props } = setup({ defaultPressed: true });
		expect(store.pressed).toBe(true);
		expect(props.pressed).toBe(true);
	});

	it("toggles after calling onPressedChange with the next value", () => {
		const onPressedChange = vi.fn();
		const { store, props } = setup({ onPressedChange });
		const d = details();
		expect(store.toggle(d)).toBe(true);
		expect(onPressedChange).toHaveBeenCalledWith(true, d);
		expect(store.pressed).toBe(true);
		expect(props.pressed).toBe(true);
	});

	it("keeps the pressed state when onPressedChange cancels", () => {
		const { store } = setup({ onPressedChange: (_pressed, d) => d.cancel() });
		expect(store.toggle(details())).toBe(false);
		expect(store.pressed).toBe(false);
	});

	it("refuses a press while disabled, without calling onPressedChange", () => {
		const onPressedChange = vi.fn();
		const { store, props } = setup({ disabled: true, onPressedChange });
		expect(store.toggle(details())).toBe(false);
		expect(onPressedChange).not.toHaveBeenCalled();
		expect(store.pressed).toBe(false);
		expect(props.pressed).toBe(false);
	});

	it("refuses a press while its group is disabled, without asking the group", () => {
		const onPressedChange = vi.fn();
		const setGroupValue = vi.fn(() => true);
		const group = {
			disabled: true,
			isValueInitialized: false,
			isPressed: () => false,
			setGroupValue,
		};
		const { store } = setup({ onPressedChange }, group);
		expect(store.toggle(details())).toBe(false);
		expect(onPressedChange).not.toHaveBeenCalled();
		expect(setGroupValue).not.toHaveBeenCalled();
	});

	it("follows a controlled pressed prop", () => {
		const { store, props } = setup({ pressed: true });
		expect(store.state.pressed).toBe(true);
		props.pressed = false;
		expect(store.state.pressed).toBe(false);
	});

	it("warns when it has no value in a group that was given values", () => {
		const error = vi.spyOn(console, "error").mockImplementation(() => {});
		const group = {
			disabled: false,
			isValueInitialized: true,
			isPressed: () => false,
			setGroupValue: () => true,
		};
		const { store } = setup({}, group);
		root(() => store.connect());
		flushSync();
		expect(error).toHaveBeenCalledWith(expect.stringContaining("has no explicit `value` prop"));
		error.mockRestore();
	});

	it("takes its place in its group's roving tab stop, and none outside a group", () => {
		const roving = new RovingFocus<PlatformTypes, CompositeItemMetadata>(
			() => ({ rtl: false, disabled: false }),
			{
				order: createFakePlatform().order,
				modifierKeys: [],
			},
		);
		const props = {
			defaultPressed: undefined,
			onPressedChange: undefined,
			disabled: undefined,
			value: "a",
		};
		const group = {
			disabled: false,
			isValueInitialized: true,
			isPressed: () => false,
			setGroupValue: () => true,
		};
		const pressed = bound(
			() => undefined,
			() => {},
		);
		const grouped = new ToggleStore(() => props, { pressed, group, roving, fallbackValue: "g" });
		const alone = new ToggleStore(() => props, {
			pressed,
			group: null,
			roving,
			fallbackValue: "g",
		});
		expect(grouped.entry?.index).toBe(0);
		expect(alone.entry).toBe(null);
	});
});
