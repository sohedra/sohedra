// NumberFieldStore and its text entry on the fake platform: the value, the text the input shows,
// steps, commits, the field's focus and blur, and the facts each text intent takes.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { NumberFieldStore } from "../../../src/components/number-field/number-field-store.svelte.js";
import type { NumberFieldStoreProps } from "../../../src/components/number-field/number-field-types.js";
import {
	type FieldRootView,
	type FieldsetView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "../../../src/foundation/form/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { createFakePlatform, fakeElement, moveFocus } from "../../kit/kit-fake-platform.js";
import { intlLocale } from "../../kit/kit-intl-locale.js";

const event = { type: "event" } as unknown;

type Props = NumberFieldStoreProps<PlatformTypes>;
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & {
	value: number | null | undefined;
};

function setup(
	initial: Partial<MutableProps> = {},
	field: FieldRootView<PlatformTypes> = NULL_FIELD,
	fieldset: FieldsetView = NULL_FIELDSET,
) {
	const props = $state<MutableProps>({
		id: undefined,
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		onValueCommitted: undefined,
		min: undefined,
		max: undefined,
		step: undefined,
		smallStep: undefined,
		largeStep: undefined,
		required: undefined,
		disabled: undefined,
		readOnly: undefined,
		name: undefined,
		allowWheelScrub: undefined,
		snapOnStep: undefined,
		allowOutOfRange: undefined,
		format: undefined,
		locale: "en-US",
		...initial,
	});
	const platform = createFakePlatform({ locale: intlLocale });
	let store!: NumberFieldStore;
	const destroy = root(() => {
		store = new NumberFieldStore(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field,
			fieldset,
			labelable: NULL_LABELABLE,
			defaultId: "input",
			platform,
		});
	});
	return { props, store, platform, destroy };
}

const change = (reason: Parameters<typeof createChangeEventDetails>[0], direction?: 1 | -1) =>
	createChangeEventDetails(reason, event, undefined, direction ? { direction } : {});

describe("NumberFieldStore", () => {
	it("formats the value for the input and writes defaultValue to an unset binding", () => {
		const { props, store, destroy } = setup({
			defaultValue: 1234.5,
			format: { style: "currency", currency: "USD" },
		});
		expect(store.value).toBe(1234.5);
		expect(props.value).toBe(1234.5);
		expect(store.inputValue).toBe("$1,234.50");
		expect(store.state).toMatchObject({ value: 1234.5, inputValue: "$1,234.50", scrubbing: false });
		destroy();
	});

	it("clamps steps but lets direct entry out of range with allowOutOfRange", () => {
		const { store, destroy } = setup({ min: 0, max: 10, allowOutOfRange: true });
		store.setValue(50, change(REASONS.inputChange));
		expect(store.value).toBe(50);
		store.increment(1, { direction: 1, reason: REASONS.keyboard, event });
		expect(store.value).toBe(10);
		destroy();
	});

	it("is disabled by a disabled fieldset outside a Field", () => {
		const off = setup({}, NULL_FIELD, { isNull: false, disabled: false });
		expect(off.store.disabled).toBe(false);
		off.destroy();
		const on = setup({}, NULL_FIELD, { isNull: false, disabled: true });
		expect(on.store.disabled).toBe(true);
		on.destroy();
	});

	it("snaps steps to the grid from min with snapOnStep", () => {
		const { store, destroy } = setup({ defaultValue: 1.3, min: 1, step: 0.5, snapOnStep: true });
		store.increment(0.5, { direction: 1, reason: REASONS.keyboard, event });
		expect(store.value).toBe(1.5);
		store.increment(0.5, { direction: -1, reason: REASONS.keyboard, event });
		expect(store.value).toBe(1);
		destroy();
	});

	it("steps exactly from the value it had, by the number of steps given", () => {
		const { store, destroy } = setup({ defaultValue: 10.1, step: 10 });
		// 10.1 - 10 === 0.09999999999999964 in binary floating point.
		store.increment(10, { direction: -1, reason: REASONS.keyboard, event });
		expect(store.value).toBe(0.1);
		store.increment(0.1, { direction: 1, reason: REASONS.scrub, event, steps: 2 });
		expect(store.value).toBe(0.3);
		destroy();
	});

	it("seeds an empty field with 0 clamped into range", () => {
		const { store, destroy } = setup({ min: 5 });
		store.increment(1, { direction: 1, reason: REASONS.incrementPress, event });
		expect(store.value).toBe(5);
		destroy();
	});

	it("steps by smallStep with alt and largeStep with shift", () => {
		const { store, destroy } = setup({ smallStep: 0.5, largeStep: 20 });
		expect(store.stepAmount({ altKey: true })).toBe(0.5);
		expect(store.stepAmount({ shiftKey: true })).toBe(20);
		expect(store.stepAmount()).toBe(1);
		destroy();
	});

	it("does not store a canceled change and reports it as not applied", () => {
		const onValueChange = vi.fn((_value: number | null, details: { cancel(): void }) =>
			details.cancel(),
		);
		const { store, destroy } = setup({ defaultValue: 1, onValueChange });
		expect(store.setValue(2, change(REASONS.inputChange))).toBe(false);
		expect(store.value).toBe(1);
		destroy();
	});

	it("counts each accepted step as a user change, and no direct entry or refused step", () => {
		const onValueChange = vi.fn();
		const { props, store, destroy } = setup({ defaultValue: 0, max: 2, onValueChange });
		store.increment(1, { direction: 1, reason: REASONS.incrementPress, event });
		store.increment(1, { direction: 1, reason: REASONS.wheel, event });
		expect(store.userChanges.count).toBe(2);

		// At the maximum, a step changes nothing.
		store.increment(1, { direction: 1, reason: REASONS.keyboard, event });
		// Typed text and autofill are announced by the input that took them.
		store.setValue(1, change(REASONS.inputChange));
		store.textEntry.autofill(0, event);
		// A value the app sets.
		props.value = 2;
		expect(store.userChanges.count).toBe(2);

		onValueChange.mockImplementation((_value, details) => details.cancel());
		store.increment(1, { direction: -1, reason: REASONS.scrub, event });
		expect(store.value).toBe(2);
		expect(store.userChanges.count).toBe(2);
		destroy();
	});

	it("keeps typed text until the input syncs", () => {
		const { store, destroy } = setup({ defaultValue: 1 });
		store.holdText("1.");
		store.setValue(1, change(REASONS.inputChange));
		expect(store.inputValue).toBe("1.");
		expect(store.hasManualInput).toBe(true);
		store.syncText();
		expect(store.inputValue).toBe("1");
		destroy();
	});

	it("commits the last stored value with generic details", () => {
		const onValueCommitted = vi.fn();
		const { store, destroy } = setup({ defaultValue: 1, onValueCommitted });
		store.increment(1, { direction: 1, reason: REASONS.wheel, event });
		store.commit(store.committedValue, REASONS.wheel, event);
		expect(onValueCommitted).toHaveBeenCalledWith(2, { reason: "wheel", event });
		destroy();
	});

	it("resets to defaultValue without onValueChange", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ defaultValue: 3, onValueChange });
		store.setValue(8, change(REASONS.inputChange));
		store.holdText("8.");
		onValueChange.mockClear();
		store.reset();
		flushSync();
		expect(store.value).toBe(3);
		expect(store.inputValue).toBe("3");
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("clears when a parent that gave a value sets it to undefined", () => {
		const { props, store, destroy } = setup({ value: 4 });
		props.value = undefined;
		expect(store.value).toBe(null);
		destroy();
	});
});

describe("NumberFieldTextEntry", () => {
	it("commits typed text on blur, clamped and formatted", () => {
		const onValueCommitted = vi.fn();
		const { store, destroy } = setup({ max: 10, onValueCommitted });
		store.textEntry.change("1000", event);
		expect(store.value).toBe(10);
		expect(store.inputValue).toBe("1000");
		store.textEntry.blur(event);
		expect(onValueCommitted).toHaveBeenLastCalledWith(10, { reason: "input-blur", event });
		expect(store.inputValue).toBe("10");
		destroy();
	});

	it("keeps the text when a typed character is invalid", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ defaultValue: 12, onValueChange });
		store.textEntry.change("12a", event);
		expect(store.inputValue).toBe("12");
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("steps on ArrowUp and commits, and leaves navigation keys to the platform", () => {
		const onValueCommitted = vi.fn();
		const { store, destroy } = setup({ defaultValue: 1, onValueCommitted });
		const key = (name: string) => ({
			key: name,
			shiftKey: false,
			ctrlKey: false,
			altKey: false,
			metaKey: false,
			composing: false,
		});
		const target = { text: "1", selectionStart: 1, selectionEnd: 1 };
		expect(store.textEntry.keyDown(key("ArrowUp"), target, event)).toBe(true);
		expect(store.value).toBe(2);
		expect(onValueCommitted).toHaveBeenLastCalledWith(2, { reason: "keyboard", event });
		expect(store.textEntry.keyDown(key("ArrowLeft"), target, event)).toBe(false);
		expect(store.textEntry.keyDown(key("x"), target, event)).toBe(true);
		expect(store.value).toBe(2);
		destroy();
	});

	it("inserts pasted text at the selection and returns the caret", () => {
		const { store, destroy } = setup({ defaultValue: 123 });
		const caret = store.textEntry.paste(
			"5",
			{ text: "123", selectionStart: 1, selectionEnd: 2 },
			event,
		);
		expect(caret).toBe(2);
		expect(store.value).toBe(153);
		expect(store.inputValue).toBe("153");
		destroy();
	});

	it("steps on the wheel only with allowWheelScrub", () => {
		const { props, store, platform, destroy } = setup({ defaultValue: 1 });
		const input = fakeElement("input");
		store.attachInput(input);
		moveFocus(platform, input);
		platform.scheduler.runMicrotasks();
		expect(store.textEntry.wheel(0, -100, {}, event)).toBe(false);
		props.allowWheelScrub = true;
		expect(store.textEntry.wheel(0, -100, {}, event)).toBe(true);
		expect(store.value).toBe(2);
		destroy();
	});
});

describe("NumberField text events", () => {
	const key = (name: string) => ({
		key: name,
		shiftKey: false,
		ctrlKey: false,
		altKey: false,
		metaKey: false,
		composing: false,
	});

	/** A field recording what the input's focus intents ask of it. */
	function createField() {
		return {
			...NULL_FIELD,
			isNull: false,
			setTouched: vi.fn(),
			focus: vi.fn(),
			blur: vi.fn(),
		} satisfies FieldRootView<PlatformTypes>;
	}

	it("change ignores a prevented change and text equal to what the input shows", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ defaultValue: 5, onValueChange });
		store.textEntry.change("6", event, { prevented: true });
		expect(store.value).toBe(5);
		expect(store.inputValue).toBe("5");
		store.textEntry.change("5", event);
		expect(store.hasManualInput).toBe(false);
		expect(onValueChange).not.toHaveBeenCalled();
		store.textEntry.change("6", event, { prevented: false });
		expect(store.value).toBe(6);
		expect(onValueChange).toHaveBeenCalledOnce();
		destroy();
	});

	it("clipboardPaste prevents the platform's paste before it applies one, and returns the caret", () => {
		const order: string[] = [];
		const onValueChange = vi.fn(() => order.push("onValueChange"));
		const { store, destroy } = setup({ defaultValue: 123, onValueChange });
		const caret = store.textEntry.clipboardPaste(
			"5",
			{ text: "123", selectionStart: 1, selectionEnd: 2 },
			event,
			{ prevented: false },
			() => order.push("prevent"),
		);
		expect(caret).toBe(2);
		expect(store.value).toBe(153);
		expect(order).toEqual(["prevent", "onValueChange"]);
		destroy();
	});

	it("clipboardPaste prevents a paste that doesn't parse, and applies nothing", () => {
		const prevent = vi.fn();
		const { store, destroy } = setup();
		const target = { text: "", selectionStart: 0, selectionEnd: 0 };
		expect(
			store.textEntry.clipboardPaste("abc", target, event, { prevented: false }, prevent),
		).toBe(null);
		expect(prevent).toHaveBeenCalledOnce();
		expect(store.value).toBe(null);
		destroy();
	});

	it("clipboardPaste leaves a prevented paste and one on a field that isn't interactive to the platform", () => {
		const prevent = vi.fn();
		const { props, store, destroy } = setup({ defaultValue: 1 });
		const target = { text: "1", selectionStart: 1, selectionEnd: 1 };
		expect(store.textEntry.clipboardPaste("2", target, event, { prevented: true }, prevent)).toBe(
			null,
		);
		props.readOnly = true;
		expect(store.textEntry.clipboardPaste("2", target, event, { prevented: false }, prevent)).toBe(
			null,
		);
		expect(prevent).not.toHaveBeenCalled();
		expect(store.value).toBe(1);
		destroy();
	});

	it("clipboardPaste warns and leaves the paste to the platform when the clipboard can't be read", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const prevent = vi.fn();
			const { store, destroy } = setup({ defaultValue: 12 });
			const target = { text: "12", selectionStart: 2, selectionEnd: 2 };
			expect(
				store.textEntry.clipboardPaste(null, target, event, { prevented: false }, prevent),
			).toBe(null);
			expect(prevent).not.toHaveBeenCalled();
			expect(store.value).toBe(12);
			expect(warnSpy).toHaveBeenCalledOnce();
			expect(warnSpy.mock.calls[0]?.[0]).toBe(
				"Sohedra: <NumberField.Input> could not read clipboard text during paste handling.",
			);
			destroy();
		} finally {
			warnSpy.mockRestore();
		}
	});

	it("keyDown leaves a prevented key to the platform", () => {
		const { store, destroy } = setup({ defaultValue: 1 });
		const target = { text: "1", selectionStart: 1, selectionEnd: 1 };
		expect(store.textEntry.keyDown(key("ArrowUp"), target, event, { prevented: true })).toBe(false);
		expect(store.value).toBe(1);
		expect(store.textEntry.keyDown(key("ArrowUp"), target, event, { prevented: false })).toBe(true);
		expect(store.value).toBe(2);
		destroy();
	});

	it("wheel steps nothing on a pinch-zoom or while the input isn't focused", () => {
		const { store, platform, destroy } = setup({ defaultValue: 1, allowWheelScrub: true });
		const input = fakeElement("input");
		store.attachInput(input);
		moveFocus(platform, fakeElement("outside"));
		platform.scheduler.runMicrotasks();
		expect(store.textEntry.wheel(0, -100, {}, event, { zoom: false })).toBe(false);
		moveFocus(platform, input);
		platform.scheduler.runMicrotasks();
		expect(store.textEntry.wheel(0, -100, {}, event, { zoom: true })).toBe(false);
		expect(store.value).toBe(1);
		expect(store.textEntry.wheel(0, -100, {}, event, { zoom: false })).toBe(true);
		expect(store.value).toBe(2);
		destroy();
	});

	it("autofill ignores a prevented change", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ defaultValue: 1, onValueChange });
		store.textEntry.autofill(5, event, { prevented: true });
		expect(store.value).toBe(1);
		expect(onValueChange).not.toHaveBeenCalled();
		store.textEntry.autofill(5, event);
		expect(store.value).toBe(5);
		destroy();
	});

	it("inputFocusIn focuses the field with the focus owner, unless prevented", () => {
		const field = createField();
		const { store, destroy } = setup({}, field);
		store.inputFocusIn({ prevented: true });
		expect(field.focus).not.toHaveBeenCalled();
		store.inputFocusIn({ prevented: false });
		expect(field.focus).toHaveBeenCalledWith(store.link);
		destroy();
	});

	it("inputFocusIn leaves the field alone once the number field is disabled", () => {
		const field = createField();
		const { props, store, destroy } = setup({}, field);
		store.inputFocusIn({ prevented: false });
		props.disabled = true;
		store.inputFocusIn({ prevented: false });
		expect(field.focus).toHaveBeenCalledOnce();
		destroy();
	});

	it("inputFocusOut touches and blurs the field, then commits the typed text", () => {
		const onValueCommitted = vi.fn();
		const field = createField();
		const { store, destroy } = setup({ onValueCommitted }, field);
		store.textEntry.change("7", event);
		store.inputFocusOut(event, { prevented: true });
		expect(field.setTouched).not.toHaveBeenCalled();
		expect(onValueCommitted).not.toHaveBeenCalled();
		store.inputFocusOut(event, { prevented: false });
		expect(field.setTouched).toHaveBeenCalledWith(true);
		expect(field.blur).toHaveBeenCalledWith(store.link);
		expect(onValueCommitted).toHaveBeenLastCalledWith(7, { reason: "input-blur", event });
		destroy();
	});

	it("inputFocusOut leaves the field alone once the number field is disabled", () => {
		const field = createField();
		const { props, store, destroy } = setup({}, field);
		store.inputFocusOut(event, { prevented: false });
		props.disabled = true;
		store.inputFocusOut(event, { prevented: false });
		expect(field.setTouched).toHaveBeenCalledOnce();
		destroy();
	});
});
