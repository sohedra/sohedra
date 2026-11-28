// FieldControlStore: its value through the binding and the default, user changes and resets,
// what its field sees, and the text intents: input, focus in and out, and Enter.
import { flushSync } from "svelte";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
	type FieldControlChangeEventDetails,
	FieldControlStore,
	type FieldControlStoreProps,
	type FieldControlValue,
	FieldStore,
} from "../../../src/components/field/index.js";
import {
	type FieldRootView as FieldRootContextValue,
	type FormValidationMode,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_FORM,
	NULL_VALIDITY_SOURCE,
} from "../../../src/foundation/form/index.js";
import {
	bound,
	createChangeEventDetails,
	type PlatformTypes,
	REASONS,
} from "../../../src/foundation/kernel/index.js";
import { createFakePlatform } from "../../kit/kit-fake-platform.js";

const event = { type: "input" } as unknown as Event;
const details = () => createChangeEventDetails(REASONS.none, event);

type Props = FieldControlStoreProps<PlatformTypes> & { value: FieldControlValue | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

function createProps(initial: Partial<MutableProps> = {}) {
	const props = $state<MutableProps>({
		value: undefined,
		defaultValue: undefined,
		onValueChange: undefined,
		disabled: undefined,
		name: undefined,
		...initial,
	});
	return props;
}

/** A field recording what its control reports. */
function createField(initial: { disabled?: boolean; name?: string } = {}) {
	const s = $state({ disabled: initial.disabled ?? false, name: initial.name });
	const release = vi.fn();
	const field = {
		...NULL_FIELD,
		isNull: false,
		get disabled() {
			return s.disabled;
		},
		get name() {
			return s.name;
		},
		attachControl: vi.fn(() => release),
		valueChanged: vi.fn(),
		reset: vi.fn(),
	} satisfies FieldRootContextValue;
	return { field, s, release };
}

/** The store over `props`: the props as one function, `value` as a `bound` pair. */
function createStore(props: MutableProps, field: FieldRootContextValue) {
	return new FieldControlStore(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		field,
	});
}

const roots: (() => void)[] = [];
function connect(store: FieldControlStore) {
	roots.push($effect.root(() => store.connect()));
	flushSync();
}

afterEach(() => {
	roots.splice(0).forEach((cleanup) => cleanup());
});

describe("FieldControlStore: value", () => {
	it("writes defaultValue to an unset binding", () => {
		const props = createProps({ defaultValue: "a" });
		const store = createStore(props, NULL_FIELD);
		expect(props.value).toBe("a");
		expect(store.serialized).toBe("a");
		expect(store.defaultSerialized).toBe("a");
		expect(store.filled).toBe(true);
	});

	it("leaves an unset binding undefined without defaultValue", () => {
		const props = createProps();
		const store = createStore(props, NULL_FIELD);
		expect(props.value).toBeUndefined();
		expect(store.serialized).toBe("");
		expect(store.filled).toBe(false);
	});

	it("keeps a bound value over defaultValue", () => {
		const props = createProps({ value: "bound", defaultValue: "a" });
		const store = createStore(props, NULL_FIELD);
		expect(props.value).toBe("bound");
		expect(store.serialized).toBe("bound");
	});

	it("serializes null to an empty string and numbers to strings", () => {
		const props = createProps({ value: null });
		const store = createStore(props, NULL_FIELD);
		expect(store.serialized).toBe("");
		expect(store.filled).toBe(false);
		props.value = 5;
		expect(store.serialized).toBe("5");
		props.value = 0;
		expect(store.filled).toBe(true);
	});

	it("calls onValueChange with the next value, then commits", () => {
		const onValueChange = vi.fn();
		const props = createProps({ onValueChange });
		const store = createStore(props, NULL_FIELD);
		const d = details();
		expect(store.setValue("typed", d)).toBe(true);
		expect(onValueChange).toHaveBeenCalledWith("typed", d);
		expect(props.value).toBe("typed");
		expect(store.serialized).toBe("typed");
	});

	it("does not commit when onValueChange cancels", () => {
		const props = createProps({
			value: "a",
			onValueChange: (_value: string, d: FieldControlChangeEventDetails<PlatformTypes>) =>
				d.cancel(),
		});
		const store = createStore(props, NULL_FIELD);
		expect(store.setValue("b", details())).toBe(false);
		expect(props.value).toBe("a");
		expect(store.serialized).toBe("a");
	});

	it("adopts a value without calling onValueChange", () => {
		const onValueChange = vi.fn();
		const props = createProps({ onValueChange });
		const store = createStore(props, NULL_FIELD);
		store.adopt("pre-hydration");
		expect(props.value).toBe("pre-hydration");
		expect(store.serialized).toBe("pre-hydration");
		expect(onValueChange).not.toHaveBeenCalled();
	});

	it("resets to defaultValue without calling onValueChange, and resets the field", () => {
		const onValueChange = vi.fn();
		const { field } = createField();
		const props = createProps({ value: "typed", defaultValue: "a", onValueChange });
		const store = createStore(props, field);
		store.reset();
		expect(props.value).toBe("a");
		expect(store.serialized).toBe("a");
		expect(onValueChange).not.toHaveBeenCalled();
		expect(field.reset).toHaveBeenCalledWith("a");
	});

	it("resets to empty without a defaultValue", () => {
		const { field } = createField();
		const props = createProps({ value: "typed" });
		const store = createStore(props, field);
		store.reset();
		expect(props.value).toBeUndefined();
		expect(store.serialized).toBe("");
		expect(field.reset).toHaveBeenCalledWith("");
	});
});

describe("FieldControlStore: field", () => {
	it("is disabled by its field or its own prop", () => {
		const { field, s } = createField();
		const props = createProps();
		const store = createStore(props, field);
		expect(store.disabled).toBe(false);
		s.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.state.disabled).toBe(true);
		expect(store.link.disabled).toBe(true);
		s.disabled = false;
		props.disabled = true;
		expect(store.disabled).toBe(true);
		expect(store.state).toEqual({ ...NULL_FIELD.state, disabled: true });
	});

	it("takes its name from the field, else its own prop", () => {
		const { field, s } = createField();
		const props = createProps({ name: "own" });
		const store = createStore(props, field);
		expect(store.name).toBe("own");
		expect(store.link.name).toBe("own");
		s.name = "field";
		expect(store.name).toBe("field");
		// The link reports the control's own name: the field derives its name from it.
		expect(store.link.name).toBe("own");
	});

	it("exposes the serialized value and filled state through the link", () => {
		const props = createProps({ value: 3 });
		const store = createStore(props, NULL_FIELD);
		expect(store.field).toBe(NULL_FIELD);
		expect(store.link.value).toBe("3");
		expect(store.link.filled).toBe(true);
	});

	it("attaches its link to the field with itself as owner token", () => {
		const { field, release } = createField();
		const store = createStore(createProps(), field);
		connect(store);
		// oxlint-disable-next-line vitest/prefer-called-exactly-once-with -- the assertions stay as they were written
		expect(field.attachControl).toHaveBeenCalledOnce();
		expect(field.attachControl).toHaveBeenCalledWith(store.link, store.link);
		roots.splice(0).forEach((cleanup) => cleanup());
		expect(release).toHaveBeenCalledOnce();
	});

	it("reports a programmatic value change to the field with validation", () => {
		const { field } = createField();
		const props = createProps({ value: "a" });
		const store = createStore(props, field);
		connect(store);
		expect(field.valueChanged).not.toHaveBeenCalled();
		props.value = "b";
		flushSync();
		// oxlint-disable-next-line vitest/prefer-called-exactly-once-with -- the assertions stay as they were written
		expect(field.valueChanged).toHaveBeenCalledOnce();
		expect(field.valueChanged).toHaveBeenCalledWith("b", true);
		props.value = null;
		flushSync();
		expect(field.valueChanged).toHaveBeenLastCalledWith("", true);
	});

	it("does not report a change that serializes the same", () => {
		const { field } = createField();
		const props = createProps({ value: "5" });
		const store = createStore(props, field);
		connect(store);
		props.value = 5;
		flushSync();
		expect(field.valueChanged).not.toHaveBeenCalled();
	});

	it("reports a user change once, after the flush", () => {
		const { field } = createField();
		const props = createProps();
		const store = createStore(props, field);
		connect(store);
		store.setValue("typed", details());
		store.link.beginUserChange();
		flushSync();
		expect(field.valueChanged).not.toHaveBeenCalled();
		store.link.endUserChange(true);
		expect(field.valueChanged).toHaveBeenCalledOnce();
		expect(field.valueChanged).toHaveBeenCalledWith("typed", true);
		flushSync();
		expect(field.valueChanged).toHaveBeenCalledOnce();
	});

	it("reports a prevented user change without validation", () => {
		const { field } = createField();
		const store = createStore(createProps(), field);
		connect(store);
		store.adopt("typed");
		store.link.beginUserChange();
		flushSync();
		store.link.endUserChange(false);
		expect(field.valueChanged.mock.calls).toEqual([["typed", false]]);
	});

	it("does not report a reset as a programmatic change", () => {
		const { field } = createField();
		const props = createProps({ value: "typed", defaultValue: "a" });
		const store = createStore(props, field);
		connect(store);
		store.reset();
		flushSync();
		expect(field.reset).toHaveBeenCalledWith("a");
		expect(field.valueChanged).not.toHaveBeenCalled();
	});
});

describe("FieldControlStore with a FieldStore", () => {
	function setup(props: MutableProps) {
		const field = new FieldStore(
			() => ({
				disabled: undefined,
				name: "f",
				validate: (value) => (value === "bad" ? "Bad" : null),
				validationMode: "onChange",
				validationDebounceTime: undefined,
				invalid: undefined,
				dirty: undefined,
				touched: undefined,
			}),
			{
				fieldset: NULL_FIELDSET,
				form: NULL_FORM,
				validitySource: NULL_VALIDITY_SOURCE,
				platform: createFakePlatform(),
			},
		);
		const store = createStore(props, field);
		roots.push(
			$effect.root(() => {
				field.connect();
				store.connect();
			}),
		);
		flushSync();
		return { field, store };
	}

	it("takes its value as the field's baseline, and makes the field dirty and validated", () => {
		const props = createProps({ defaultValue: "a" });
		const { field, store } = setup(props);
		expect(field.validityData.initialValue).toBe("a");
		expect(field.filled).toBe(true);
		expect(field.getValue()).toBe("a");
		expect(store.name).toBe("f");

		props.value = "bad";
		flushSync();
		expect(field.dirty).toBe(true);
		expect(field.valid).toBe(false);
		expect(field.validityData.errors).toEqual(["Bad"]);

		store.reset();
		flushSync();
		expect(props.value).toBe("a");
		expect(field.dirty).toBe(false);
		expect(field.valid).toBeNull();
		expect(field.validityData.initialValue).toBe("a");
	});
});

describe("FieldControlStore: text events", () => {
	/** A field on a fake scheduler, recording what the control's intents ask of it. */
	function createTextField(
		initial: { validationMode?: FormValidationMode; initialValue?: string | null } = {},
	) {
		const platform = createFakePlatform();
		const formElement = {};
		const form = { ...NULL_FORM, isNull: false, element: formElement, submitCount: 0 };
		const field = {
			...NULL_FIELD,
			isNull: false,
			scheduler: platform.scheduler,
			validationMode: initial.validationMode ?? "onSubmit",
			validityData: { ...NULL_FIELD.validityData, initialValue: initial.initialValue ?? null },
			form,
			attachControl: vi.fn(() => () => {}),
			valueChanged: vi.fn(),
			setTouched: vi.fn(),
			focus: vi.fn(),
			blur: vi.fn(),
			commit: vi.fn(async () => {}),
		} satisfies FieldRootContextValue;
		return { field, form, formElement, scheduler: platform.scheduler };
	}

	function createTextStore(props: MutableProps, field: FieldRootContextValue, flush?: () => void) {
		return new FieldControlStore(() => props, {
			value: bound(
				() => props.value,
				(next) => (props.value = next),
			),
			field,
			flush,
		});
	}

	it("input proposes the text, then reports it once after the flush", () => {
		const onValueChange = vi.fn();
		const { field } = createTextField();
		const props = createProps({ onValueChange });
		const order: string[] = [];
		field.valueChanged.mockImplementation(() => order.push("valueChanged"));
		const store = createTextStore(props, field, () => order.push("flush"));
		connect(store);
		expect(store.input("typed", event, { prevented: false })).toBe(true);
		expect(onValueChange).toHaveBeenCalledOnce();
		expect(onValueChange.mock.calls[0]?.[0]).toBe("typed");
		expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.none);
		expect(onValueChange.mock.calls[0]?.[1].event).toBe(event);
		expect(props.value).toBe("typed");
		expect(order).toEqual(["flush", "valueChanged"]);
		expect(field.valueChanged).toHaveBeenCalledWith("typed", true);
	});

	it("input returns false and reports nothing when the change is canceled", () => {
		const { field } = createTextField();
		const props = createProps({
			value: "a",
			onValueChange: (_value: string, d: FieldControlChangeEventDetails<PlatformTypes>) =>
				d.cancel(),
		});
		const flush = vi.fn();
		const store = createTextStore(props, field, flush);
		connect(store);
		expect(store.input("b", event, { prevented: false })).toBe(false);
		expect(props.value).toBe("a");
		expect(flush).not.toHaveBeenCalled();
		expect(field.valueChanged).not.toHaveBeenCalled();
	});

	it("input changes the value of a prevented event without validating it", () => {
		const { field } = createTextField();
		const props = createProps();
		const store = createTextStore(props, field);
		connect(store);
		expect(store.input("typed", event, { prevented: true })).toBe(true);
		expect(props.value).toBe("typed");
		expect(field.valueChanged.mock.calls).toEqual([["typed", false]]);
	});

	it("input proposes text equal to the value, unless the platform echoes writes", () => {
		const onValueChange = vi.fn();
		const { field } = createTextField();
		const props = createProps({ value: "a", onValueChange });
		const store = createTextStore(props, field);
		connect(store);
		expect(store.input("a", event, { prevented: false })).toBe(true);
		expect(onValueChange).toHaveBeenCalledOnce();

		const echoing = createProps({ value: "a", onValueChange, echoesWrites: true });
		const echoStore = createTextStore(echoing, field);
		connect(echoStore);
		expect(echoStore.input("a", event, { prevented: false })).toBe(true);
		expect(onValueChange).toHaveBeenCalledOnce();
		expect(echoStore.input("b", event, { prevented: false })).toBe(true);
		expect(onValueChange).toHaveBeenCalledTimes(2);
		expect(echoing.value).toBe("b");
	});

	it("focusIn focuses the field with its focus owner, unless the control is disabled", () => {
		const { field } = createTextField();
		const props = createProps();
		const store = createTextStore(props, field);
		store.focusIn();
		// oxlint-disable-next-line vitest/prefer-called-exactly-once-with -- the assertions stay as they were written
		expect(field.focus).toHaveBeenCalledWith(store.focusOwner);
		props.disabled = true;
		store.focusIn();
		expect(field.focus).toHaveBeenCalledOnce();
	});

	it("focusOut touches and blurs the field, and validates only in onBlur mode", () => {
		const { field, scheduler } = createTextField();
		const store = createTextStore(createProps(), field);
		store.focusOut("text");
		expect(field.setTouched).toHaveBeenCalledWith(true);
		expect(field.blur).toHaveBeenCalledWith(store.focusOwner);
		expect(field.commit).not.toHaveBeenCalled();
		expect(scheduler.pending.microtasks).toBe(0);
	});

	it("focusOut in onBlur mode validates the text, and a value normalised after it", () => {
		const { field, scheduler } = createTextField({ validationMode: "onBlur" });
		const props = createProps({ value: " a " });
		const flush = vi.fn();
		const store = createTextStore(props, field, flush);
		store.focusOut(" a ");
		expect(field.commit.mock.calls).toEqual([[" a "]]);
		props.value = "a";
		scheduler.runMicrotasks();
		expect(flush).toHaveBeenCalledOnce();
		expect(field.commit.mock.calls).toEqual([[" a "], ["a"]]);
	});

	it("focusOut does not validate again for an unchanged value or one back at the initial value", () => {
		const { field, scheduler } = createTextField({ validationMode: "onBlur", initialValue: "" });
		const props = createProps({ value: "typed" });
		const store = createTextStore(props, field);
		store.focusOut("typed");
		scheduler.runMicrotasks();
		expect(field.commit.mock.calls).toEqual([["typed"]]);
		store.focusOut("typed");
		props.value = "";
		scheduler.runMicrotasks();
		expect(field.commit.mock.calls).toEqual([["typed"], ["typed"]]);
	});

	it("focusOut's later validation does not run once the control is gone", () => {
		const { field, scheduler } = createTextField({ validationMode: "onBlur" });
		const props = createProps({ value: " a " });
		const store = createTextStore(props, field);
		const stop = $effect.root(() => store.connect());
		flushSync();
		store.focusOut(" a ");
		props.value = "a";
		stop();
		flushSync();
		scheduler.runMicrotasks();
		expect(field.commit.mock.calls).toEqual([[" a "]]);
	});

	it("enter outside its field's form touches and validates the text now", () => {
		const { field, scheduler } = createTextField();
		const store = createTextStore(createProps(), field);
		store.enter(() => "now", { prevented: false, form: null });
		expect(field.setTouched).toHaveBeenCalledWith(true);
		expect(field.commit.mock.calls).toEqual([["now"]]);
		store.enter(() => "other", { prevented: false, form: {} });
		expect(field.commit.mock.calls).toEqual([["now"], ["other"]]);
		expect(scheduler.pending.timeouts).toBe(0);
	});

	it("enter in its field's form validates the text it reads later, unless the form submitted", () => {
		const { field, form, formElement, scheduler } = createTextField();
		const store = createTextStore(createProps(), field);
		connect(store);
		let text = "first";
		store.enter(() => text, { prevented: false, form: formElement });
		expect(field.setTouched).toHaveBeenCalledWith(true);
		expect(field.commit).not.toHaveBeenCalled();
		text = "latest";
		scheduler.advance(0);
		expect(field.commit.mock.calls).toEqual([["latest"]]);

		store.enter(() => text, { prevented: false, form: formElement });
		form.submitCount += 1;
		scheduler.advance(0);
		expect(field.commit).toHaveBeenCalledOnce();
	});

	it("enter restarts a pending fallback, validates a prevented Enter now, and stops at teardown", () => {
		const { field, formElement, scheduler } = createTextField();
		const store = createTextStore(createProps(), field);
		connect(store);
		store.enter(() => "a", { prevented: false, form: formElement });
		store.enter(() => "b", { prevented: false, form: formElement });
		expect(scheduler.pending.timeouts).toBe(1);
		store.enter(() => "prevented", { prevented: true, form: formElement });
		expect(field.setTouched).toHaveBeenCalledTimes(3);
		expect(field.commit.mock.calls).toEqual([["prevented"]]);
		scheduler.advance(0);
		expect(field.commit.mock.calls).toEqual([["prevented"], ["b"]]);

		store.enter(() => "c", { prevented: false, form: formElement });
		roots.splice(0).forEach((cleanup) => cleanup());
		scheduler.advance(0);
		expect(field.commit.mock.calls).toEqual([["prevented"], ["b"]]);
	});
});
