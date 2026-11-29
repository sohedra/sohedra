// ToggleStore outside a group: its defaults and binding, a press and its refusals, and a controlled
// pressed prop; and a press refused by a disabled group.
import { describe, expect, it, vi } from "vitest";

import {
	type ToggleGroupView,
	ToggleStore,
	type ToggleStoreProps,
} from "../../../src/components/toggle/index.js";
import { bound, type PlatformTypes } from "../../../src/foundation/kernel/index.js";
import { changeDetails as details } from "../../kit/kit-details.js";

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
});
