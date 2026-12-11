// OTPFieldStore and its text entry on the fake platform: the value and what a change queues until
// it is applied (the focus and the completion), the active slot, a form reset, and the facts each
// text intent of the slots takes.
import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { OTPFieldStore } from "../../../src/components/otp-field/otp-field-store.svelte.js";
import type { OTPFieldStoreProps } from "../../../src/components/otp-field/otp-field-types.js";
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
import {
	createFakePlatform,
	fakeElement,
	focusApp,
	leaveFocus,
	moveFocus,
} from "../../kit/kit-fake-platform.js";

const event = { type: "event" } as never;

type Props = OTPFieldStoreProps<PlatformTypes>;
type MutableProps = { -readonly [K in keyof Props]: Props[K] } & { value: string | undefined };

const defaults: MutableProps = {
	id: "otp",
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	onValueInvalid: undefined,
	onValueComplete: undefined,
	length: 4,
	autoSubmit: undefined,
	mask: undefined,
	autoComplete: undefined,
	inputMode: undefined,
	validationType: undefined,
	normalizeValue: undefined,
	disabled: undefined,
	readOnly: undefined,
	required: undefined,
	name: undefined,
	form: undefined,
	ariaLabelledBy: undefined,
	direction: "ltr",
};

/** Slots as elements the fake platform orders by creation. */
function createSlots(count: number) {
	return Array.from({ length: count }, (_, index) => ({ slot: index }));
}

function setup(
	initial: Partial<MutableProps> = {},
	options: {
		declineWrites?: boolean;
		field?: FieldRootView<PlatformTypes>;
		fieldset?: FieldsetView;
	} = {},
) {
	const props = $state<MutableProps>({ ...defaults, ...initial });
	const elements = createSlots(props.length);
	const focus = vi.fn();
	const requestSubmit = vi.fn();
	const platform = createFakePlatform({
		order: { compare: (a, b) => elements.indexOf(a as never) - elements.indexOf(b as never) },
		focus: { focus },
		form: { requestSubmit },
	});
	let store!: OTPFieldStore;
	const destroy = root(() => {
		store = new OTPFieldStore(() => props, {
			// A binding that keeps its own value: writes are declined, `props.value` is the source.
			value: bound(
				() => props.value,
				options.declineWrites ? () => {} : (next) => (props.value = next),
			),
			field: options.field ?? NULL_FIELD,
			fieldset: options.fieldset ?? NULL_FIELDSET,
			labelable: NULL_LABELABLE,
			defaultId: "generated",
			platform,
		});
		store.connect();
		for (const element of elements) {
			store.slots.register(
				element,
				{ metadata: null, facts: () => ({}) as never },
				store.slots.createOwner(),
			);
		}
	});
	flushSync();
	return { props, store, elements, focus, requestSubmit, destroy, platform };
}

const change = (reason: Parameters<typeof createChangeEventDetails>[0]) =>
	createChangeEventDetails(reason, event) as never;

describe("OTPFieldStore", () => {
	it("normalizes the default value and writes it to an unset binding", () => {
		const { props, store, destroy } = setup({ defaultValue: "1a2b345" });
		expect(store.value).toBe("1234");
		expect(props.value).toBe("1a2b345");
		expect(store.state).toMatchObject({ value: "1234", complete: true, filled: true, length: 4 });
		destroy();
	});

	it("calls onValueChange with the normalized value and stores it unless canceled", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ onValueChange });
		expect(store.setValue("1x2", change(REASONS.inputChange))).toBe("12");
		expect(onValueChange).toHaveBeenCalledWith(
			"12",
			expect.objectContaining({ reason: "input-change" }),
		);
		expect(store.value).toBe("12");

		onValueChange.mockImplementation((_value, details) => details.cancel());
		expect(store.setValue("123", change(REASONS.inputChange))).toBeNull();
		expect(store.value).toBe("12");

		// An unchanged value is no change.
		onValueChange.mockClear();
		expect(store.setValue("12", change(REASONS.inputChange))).toBeNull();
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("reports completion once the completing value is applied, and focuses the queued slot", () => {
		const onValueComplete = vi.fn();
		const { store, elements, focus, destroy } = setup({ onValueComplete });
		const value = store.setValue("1234", change(REASONS.inputChange));
		store.queueFocus(3, value!);
		expect(onValueComplete).not.toHaveBeenCalled();
		expect(focus).not.toHaveBeenCalled();

		flushSync();
		expect(focus).toHaveBeenCalledWith(elements[3], { select: true });
		expect(onValueComplete).toHaveBeenCalledOnce();
		expect(onValueComplete.mock.calls[0]![0]).toBe("1234");
		expect(onValueComplete.mock.calls[0]![1].reason).toBe("input-change");
		destroy();
	});

	it("reports a complete paste over the same complete value at once, without a change", () => {
		const onValueChange = vi.fn();
		const onValueComplete = vi.fn();
		const { store, destroy } = setup({ defaultValue: "1234", onValueChange, onValueComplete });
		expect(store.setValue("1234", change(REASONS.inputPaste))).toBeNull();
		expect(onValueChange).not.toHaveBeenCalled();
		expect(onValueComplete).toHaveBeenCalledOnce();
		expect(onValueComplete.mock.calls[0]![1].reason).toBe("input-paste");

		// Typing doesn't complete an already complete value again.
		store.setValue("4321", change(REASONS.inputChange));
		flushSync();
		expect(onValueComplete).toHaveBeenCalledOnce();
		destroy();
	});

	it("applies the queued focus and completion when a declined controlled value arrives later", () => {
		const onValueComplete = vi.fn();
		const { props, store, elements, focus, destroy } = setup(
			{ value: "", onValueComplete },
			{ declineWrites: true },
		);
		const value = store.setValue("1234", change(REASONS.inputChange));
		expect(value).toBe("1234");
		store.queueFocus(3, value!);
		flushSync();
		expect(store.value).toBe("");
		expect(focus).not.toHaveBeenCalled();

		props.value = "1234";
		flushSync();
		expect(focus).toHaveBeenCalledWith(elements[3], { select: true });
		expect(onValueComplete).toHaveBeenCalledWith("1234", expect.anything());
		destroy();
	});

	it("drops a queued focus and completion when another value arrives", () => {
		const onValueComplete = vi.fn();
		const { props, store, focus, destroy } = setup(
			{ value: "", onValueComplete },
			{ declineWrites: true },
		);
		store.queueFocus(3, store.setValue("1234", change(REASONS.inputChange))!);
		props.value = "4321";
		flushSync();
		expect(focus).not.toHaveBeenCalled();
		expect(onValueComplete).not.toHaveBeenCalled();
		destroy();
	});

	it("submits the form through the hidden input, else the first slot, with autoSubmit", () => {
		const { store, elements, requestSubmit, destroy } = setup({ autoSubmit: true });
		store.setValue("1234", change(REASONS.inputChange));
		flushSync();
		expect(requestSubmit).toHaveBeenCalledWith(elements[0]);

		const hidden = { hidden: true };
		store.attachHiddenInput(hidden);
		store.setValue("", change(REASONS.keyboard));
		store.setValue("4321", change(REASONS.inputPaste));
		flushSync();
		expect(requestSubmit).toHaveBeenLastCalledWith(hidden);
		destroy();
	});

	it("makes the end of the value the active slot, or the focused slot", () => {
		const { store, elements, focus, destroy } = setup({ defaultValue: "12" });
		expect(store.activeIndex).toBe(2);

		const owner = {};
		store.setSlotFocused(owner, true);
		expect(store.slotFocused(1)).toBe(true);
		expect(store.activeIndex).toBe(1);
		expect(store.state.focused).toBe(true);

		// A slot past the end hands focus to the end.
		expect(store.slotFocused(3)).toBe(false);
		expect(focus).toHaveBeenCalledWith(elements[2], { select: true });

		// Only the slot that holds the focused state releases it.
		store.setSlotFocused({}, false);
		expect(store.state.focused).toBe(true);
		store.setSlotFocused(owner, false);
		expect(store.state.focused).toBe(false);
		destroy();
	});

	it("doesn't take the focused state while disabled", () => {
		const { store, destroy } = setup({ disabled: true });
		store.setSlotFocused({}, true);
		expect(store.state.focused).toBe(false);
		destroy();
	});

	it("is disabled by a disabled fieldset outside a Field", () => {
		const off = setup({}, { fieldset: { isNull: false, disabled: false } });
		expect(off.store.disabled).toBe(false);
		off.destroy();
		const on = setup({}, { fieldset: { isNull: false, disabled: true } });
		expect(on.store.disabled).toBe(true);
		on.destroy();
	});

	it("restores defaultValue on a form reset without onValueChange", () => {
		const onValueChange = vi.fn();
		const { store, destroy } = setup({ defaultValue: "12", onValueChange });
		store.setValue("1234", change(REASONS.inputChange));
		onValueChange.mockClear();
		store.reset();
		expect(store.value).toBe("12");
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("derives the slots' ids, patterns and keyboard from the props", () => {
		const { props, store, destroy } = setup();
		expect([0, 1, 3].map((index) => store.slotId(index))).toEqual(["otp", "otp-2", "otp-4"]);
		expect(store.slotPattern).toBe("\\d{1}");
		expect(store.pattern).toBe("\\d{4}");
		expect(store.inputMode).toBe("numeric");
		props.validationType = "none";
		expect(store.pattern).toBeUndefined();
		expect(store.inputMode).toBeUndefined();
		props.inputMode = "tel";
		expect(store.inputMode).toBe("tel");
		destroy();
	});
});

describe("OTPField text events", () => {
	const typing = { prevented: false };

	/** A task passes, with Svelte's flush in its microtasks: a focus leave is decided. */
	function afterATask(platform: ReturnType<typeof setup>["platform"]) {
		platform.scheduler.runMicrotasks();
		flushSync();
		platform.scheduler.advance(0);
		flushSync();
	}

	/** A field recording what leaving the OTP field asks of it. */
	function createField() {
		return {
			...NULL_FIELD,
			isNull: false,
			setTouched: vi.fn(),
			focus: vi.fn(),
			blur: vi.fn(),
		} satisfies FieldRootView<PlatformTypes>;
	}

	it("input enters typed text and shows the slot, focusing the next one", () => {
		const onValueChange = vi.fn();
		const { store, elements, focus, destroy } = setup({ onValueChange });
		expect(store.textEntry.input(0, "1", event, typing)).toBe("show");
		expect(store.value).toBe("1");
		expect(onValueChange).toHaveBeenCalledOnce();
		flushSync();
		expect(focus).toHaveBeenLastCalledWith(elements[1], { select: true });
		destroy();
	});

	it("input selects a filled slot again when only rejected characters were typed", () => {
		const { store, destroy } = setup({ defaultValue: "12" });
		expect(store.textEntry.input(0, "a", event, typing)).toBe("select");
		expect(store.value).toBe("12");
		destroy();
	});

	it("input shows the slot again for a prevented change or a field that isn't interactive", () => {
		const onValueChange = vi.fn();
		const { props, store, destroy } = setup({ defaultValue: "1", onValueChange });
		expect(store.textEntry.input(1, "2", event, { prevented: true })).toBe("show");
		props.readOnly = true;
		expect(store.textEntry.input(1, "2", event, typing)).toBe("show");
		expect(store.value).toBe("1");
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("input leaves text being composed to the platform, after the prevented check", () => {
		const onValueChange = vi.fn();
		const { props, store, destroy } = setup({ onValueChange });
		expect(store.textEntry.input(0, "12", event, { prevented: false, composing: true })).toBe(
			"buffer",
		);
		expect(store.textEntry.input(0, "12", event, { prevented: true, composing: true })).toBe(
			"show",
		);
		props.disabled = true;
		expect(store.textEntry.input(0, "12", event, { prevented: false, composing: true })).toBe(
			"show",
		);
		expect(store.value).toBe("");
		expect(onValueChange).not.toHaveBeenCalled();
		destroy();
	});

	it("clipboardPaste prevents the platform's paste before it enters the text", () => {
		const order: string[] = [];
		const onValueChange = vi.fn(() => order.push("onValueChange"));
		const { store, destroy } = setup({ onValueChange });
		expect(
			store.textEntry.clipboardPaste(0, "1234", event, typing, () => order.push("prevent")),
		).toBe("show");
		expect(store.value).toBe("1234");
		expect(order).toEqual(["prevent", "onValueChange"]);
		destroy();
	});

	it("clipboardPaste leaves a prevented paste and one on a field that isn't interactive to the platform", () => {
		const prevent = vi.fn();
		const { props, store, destroy } = setup();
		expect(store.textEntry.clipboardPaste(0, "12", event, { prevented: true }, prevent)).toBe(null);
		props.disabled = true;
		expect(store.textEntry.clipboardPaste(0, "12", event, typing, prevent)).toBe(null);
		expect(prevent).not.toHaveBeenCalled();
		expect(store.value).toBe("");
		destroy();
	});

	it("clipboardPaste warns and leaves the paste to the platform when the clipboard can't be read", () => {
		const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
		try {
			const prevent = vi.fn();
			const { store, destroy } = setup();
			expect(store.textEntry.clipboardPaste(0, null, event, typing, prevent)).toBe(null);
			expect(prevent).not.toHaveBeenCalled();
			expect(warnSpy).toHaveBeenCalledOnce();
			expect(warnSpy.mock.calls[0]?.[0]).toBe(
				"Sohedra: <OTPField.Input> could not read clipboard text during paste handling.",
			);
			destroy();
		} finally {
			warnSpy.mockRestore();
		}
	});

	it("keyDown leaves a prevented key and one during a composition to the platform", () => {
		const { store, destroy } = setup({ defaultValue: "12" });
		const backspace = {
			key: "Backspace",
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			fullSelection: true,
		};
		expect(store.textEntry.keyDown(1, backspace, event, { prevented: true })).toBe(false);
		expect(
			store.textEntry.keyDown(1, backspace, event, { prevented: false, composing: true }),
		).toBe(false);
		expect(store.value).toBe("12");
		expect(store.textEntry.keyDown(1, backspace, event, typing)).toBe(true);
		expect(store.value).toBe("1");
		destroy();
	});

	it("counts each accepted entry as a user change, and no autofill or refused entry", () => {
		const onValueChange = vi.fn();
		const { props, store, destroy } = setup({ defaultValue: "12", onValueChange });
		const backspace = {
			key: "Backspace",
			ctrlKey: false,
			metaKey: false,
			altKey: false,
			fullSelection: true,
		};
		store.textEntry.input(2, "3", event, typing);
		store.textEntry.keyDown(2, backspace, event, typing);
		expect(store.value).toBe("12");
		expect(store.userChanges.count).toBe(2);

		// The hidden input announced its autofill; a value the app sets is no user change.
		store.textEntry.autofill("1234", event);
		props.value = "12";
		// Rejected characters change nothing.
		store.textEntry.input(2, "a", event, typing);
		expect(store.userChanges.count).toBe(2);

		onValueChange.mockImplementation((_value, details) => details.cancel());
		store.textEntry.input(2, "3", event, typing);
		expect(store.value).toBe("12");
		expect(store.userChanges.count).toBe(2);
		destroy();
	});

	it("autofill ignores a prevented change", () => {
		const { store, destroy } = setup();
		store.textEntry.autofill("1234", event, { prevented: true });
		expect(store.value).toBe("");
		store.textEntry.autofill("1234", event);
		expect(store.value).toBe("1234");
		destroy();
	});

	it("slotPress focuses the slot and asks the platform to prevent its own handling", () => {
		const { props, store, elements, focus, destroy } = setup({ defaultValue: "12" });
		expect(store.slotPress(1, { prevented: true })).toBe(false);
		props.disabled = true;
		expect(store.slotPress(1, typing)).toBe(false);
		expect(focus).not.toHaveBeenCalled();
		props.disabled = false;
		expect(store.slotPress(1, typing)).toBe(true);
		expect(focus).toHaveBeenCalledWith(elements[1], { select: true });
		destroy();
	});

	it("slotFocusIn takes the focused state and the active slot, unless prevented", () => {
		const field = createField();
		const { store, elements, focus, destroy } = setup({ defaultValue: "12" }, { field });
		const owner = {};
		expect(store.slotFocusIn(owner, 1, { prevented: true })).toBe(false);
		expect(store.focused).toBe(false);
		expect(store.slotFocusIn(owner, 1, typing)).toBe(true);
		expect(store.focused).toBe(true);
		expect(field.focus).toHaveBeenCalledWith(owner);
		expect(store.activeIndex).toBe(1);
		// A slot past the end hands focus to the end and isn't selected.
		expect(store.slotFocusIn(owner, 3, typing)).toBe(false);
		expect(focus).toHaveBeenCalledWith(elements[2], { select: true });
		destroy();
	});

	it("slotFocusOut keeps the focused state for a prevented blur or a move inside the root", () => {
		const field = createField();
		const { store, platform, destroy } = setup({}, { field });
		const rootElement = fakeElement("root");
		store.attachRoot(rootElement);
		moveFocus(platform, fakeElement("slot 0", rootElement));
		store.slotFocusIn({}, 0, typing);
		store.slotFocusOut({ prevented: true });
		moveFocus(platform, fakeElement("slot 1", rootElement));
		store.slotFocusOut(typing);
		afterATask(platform);
		expect(store.focused).toBe(true);
		expect(field.setTouched).not.toHaveBeenCalled();
		moveFocus(platform, fakeElement("outside"));
		store.slotFocusOut(typing);
		afterATask(platform);
		expect(store.focused).toBe(false);
		expect(field.setTouched).toHaveBeenCalledWith(true);
		destroy();
	});

	it("slotFocusOut leaves the field when the window loses focus, though the slot keeps the page's", () => {
		const field = createField();
		const { store, platform, destroy } = setup({}, { field });
		const rootElement = fakeElement("root");
		store.attachRoot(rootElement);
		const slot = fakeElement("slot", rootElement);
		moveFocus(platform, slot);
		store.slotFocusIn({}, 0, typing);
		store.slotFocusOut(typing);
		focusApp(platform, false);
		afterATask(platform);
		expect(store.focused).toBe(false);
		expect(field.setTouched).toHaveBeenCalledWith(true);
		destroy();
	});

	it("slotFocusOut without where focus went waits for a slot to take focus", () => {
		const field = createField();
		const { store, platform, destroy } = setup({}, { field });
		const rootElement = fakeElement("root");
		store.attachRoot(rootElement);
		const slot = fakeElement("slot", rootElement);
		const owner = {};
		moveFocus(platform, slot);
		store.slotFocusIn(owner, 0, typing);
		leaveFocus(platform);
		store.slotFocusOut(typing);
		expect(store.focused).toBe(true);
		moveFocus(platform, slot);
		store.slotFocusIn(owner, 0, typing);
		afterATask(platform);
		expect(store.focused).toBe(true);
		expect(field.setTouched).not.toHaveBeenCalled();

		leaveFocus(platform);
		store.slotFocusOut(typing);
		afterATask(platform);
		expect(store.focused).toBe(false);
		expect(field.setTouched).toHaveBeenCalledOnce();

		moveFocus(platform, slot);
		store.slotFocusIn(owner, 0, typing);
		leaveFocus(platform);
		store.slotFocusOut(typing);
		destroy();
		afterATask(platform);
		expect(field.setTouched).toHaveBeenCalledOnce();
	});
});

describe("OTPFieldStore, a value that shrinks from outside", () => {
	const typing = { prevented: false };

	/** A controlled field of four slots holding "1234", with slot `index` focused. */
	function focusedAt(index: number) {
		const context = setup({ value: "1234" });
		context.store.slotFocusIn({}, index, typing);
		context.focus.mockClear();
		return context;
	}

	it.each([
		{ name: "cleared", next: "", index: 0 },
		{ name: "shortened", next: "12", index: 2 },
	])("moves focus to the first empty slot when it is $name past the focused slot", (row) => {
		const { props, store, elements, focus, destroy } = focusedAt(3);

		props.value = row.next;
		flushSync();

		expect(focus).toHaveBeenCalledExactlyOnceWith(elements[row.index], { select: true });
		expect(store.activeIndex).toBe(row.index);
		destroy();
	});

	it("leaves focus on a slot the shorter value still reaches", () => {
		const { props, store, focus, destroy } = focusedAt(1);

		props.value = "12";
		flushSync();

		expect(focus).not.toHaveBeenCalled();
		expect(store.activeIndex).toBe(1);
		destroy();
	});

	it("moves no focus while no slot is focused", () => {
		const { props, store, focus, destroy } = setup({ value: "1234" });

		props.value = "";
		flushSync();

		expect(focus).not.toHaveBeenCalled();
		expect(store.activeIndex).toBe(0);
		destroy();
	});
});
