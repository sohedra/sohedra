// FieldControlStore: its value through the binding and the default, user changes and resets,
// what its field sees, and the text intents: input, focus in and out, and Enter.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import {
	type FieldControlChangeEventDetails,
	FieldControlStore,
	type FieldControlStoreProps,
	type FieldControlValue,
} from "../../../src/components/field/index.js";
import {
	type FieldRootView,
	type FieldsetView,
	NULL_FIELD,
	NULL_FIELDSET,
	NULL_FORM,
	NULL_LABELABLE,
	NULL_VALIDITY_SOURCE,
} from "../../../src/foundation/form/index.js";
import { bound, type PlatformTypes, REASONS } from "../../../src/foundation/kernel/index.js";
import { changeDetails } from "../../kit/kit-details.js";
import { root, track } from "../../kit/kit-effects.svelte.js";
import { createField, fieldStandIn, formStandIn } from "../../kit/kit-form.svelte.js";
import { event } from "../../kit/kit-stand-ins.js";

/** Field.Control's props as `$state`, the way the component exposes them, with the binding. */
type Props = FieldControlStoreProps<PlatformTypes> & { value: FieldControlValue | undefined };
type MutableProps = { -readonly [K in keyof Props]: Props[K] };

const DEFAULTS: MutableProps = {
	value: undefined,
	defaultValue: undefined,
	onValueChange: undefined,
	disabled: undefined,
	name: undefined,
};

const INPUT = event("input");
const details = () => changeDetails(REASONS.none, "input");

/** The store as Field.Control builds it, in `field` when given; connected when `deps.connect`. */
function setup(
	initial: Partial<MutableProps> = {},
	deps: {
		field?: FieldRootView;
		fieldset?: FieldsetView;
		connect?: boolean;
	} = {},
) {
	const onValueChange = vi.fn();
	const props = $state<MutableProps>({ ...DEFAULTS, onValueChange, ...initial });
	const store = new FieldControlStore(() => props, {
		value: bound(
			() => props.value,
			(next) => (props.value = next),
		),
		field: deps.field ?? NULL_FIELD,
		fieldset: deps.fieldset ?? NULL_FIELDSET,
		labelable: NULL_LABELABLE,
	});
	let disconnect = () => {};
	if (deps.connect) {
		disconnect = root(() => store.connect());
		flushSync();
	}
	return { store, props, onValueChange, disconnect };
}

/** A field in a form whose element is `formElement`, as the text intents need it. */
function textField(options: Parameters<typeof fieldStandIn>[0] = {}) {
	const formElement = {};
	const form = formStandIn({ element: formElement });
	const standIn = fieldStandIn({ ...options, form: form.form });
	return { ...standIn, formElement, formState: form.state };
}

describe("FieldControlStore", () => {
	describe("value", () => {
		it("writes defaultValue to an unset binding", () => {
			const { store, props } = setup({ defaultValue: "a" });
			expect(props.value).toBe("a");
			expect(store.serialized).toBe("a");
			expect(store.defaultSerialized).toBe("a");
			expect(store.filled).toBe(true);
		});

		it("leaves an unset binding undefined without defaultValue", () => {
			const { store, props } = setup();
			expect(props.value).toBeUndefined();
			expect(store.serialized).toBe("");
			expect(store.filled).toBe(false);
		});

		it("keeps a bound value over defaultValue", () => {
			const { store, props } = setup({ value: "bound", defaultValue: "a" });
			expect(props.value).toBe("bound");
			expect(store.serialized).toBe("bound");
		});

		it("serializes null to an empty string and numbers to strings", () => {
			const { store, props } = setup({ value: null });
			expect(store.serialized).toBe("");
			expect(store.filled).toBe(false);
			props.value = 5;
			expect(store.serialized).toBe("5");
			props.value = 0;
			expect(store.filled).toBe(true);
		});

		it("calls onValueChange with the next value, then commits", () => {
			const { store, props, onValueChange } = setup();
			const d = details();
			expect(store.setValue("typed", d)).toBe(true);
			expect(onValueChange).toHaveBeenCalledWith("typed", d);
			expect(props.value).toBe("typed");
			expect(store.serialized).toBe("typed");
		});

		it("does not commit when onValueChange cancels", () => {
			const { store, props } = setup({
				value: "a",
				onValueChange: (_value: string, d: FieldControlChangeEventDetails<PlatformTypes>) =>
					d.cancel(),
			});
			expect(store.setValue("b", details())).toBe(false);
			expect(props.value).toBe("a");
			expect(store.serialized).toBe("a");
		});

		it("adopts a value without calling onValueChange", () => {
			const { store, props, onValueChange } = setup();
			store.adopt("pre-hydration");
			expect(props.value).toBe("pre-hydration");
			expect(store.serialized).toBe("pre-hydration");
			expect(onValueChange).not.toHaveBeenCalled();
		});

		it("resets to defaultValue without calling onValueChange, and resets the field", () => {
			const { field } = fieldStandIn();
			const { store, props, onValueChange } = setup(
				{ value: "typed", defaultValue: "a" },
				{ field },
			);
			store.reset();
			expect(props.value).toBe("a");
			expect(store.serialized).toBe("a");
			expect(onValueChange).not.toHaveBeenCalled();
			expect(field.reset).toHaveBeenCalledWith("a");
		});

		it("resets to empty without a defaultValue", () => {
			const { field } = fieldStandIn();
			const { store, props } = setup({ value: "typed" }, { field });
			store.reset();
			expect(props.value).toBeUndefined();
			expect(store.serialized).toBe("");
			expect(field.reset).toHaveBeenCalledWith("");
		});
	});

	describe("in a field", () => {
		it("is disabled by its field or its own prop", () => {
			const { field, state } = fieldStandIn();
			const { store, props } = setup({}, { field });
			expect(store.disabled).toBe(false);
			state.disabled = true;
			expect(store.disabled).toBe(true);
			expect(store.state.disabled).toBe(true);
			expect(store.link.disabled).toBe(true);
			state.disabled = false;
			props.disabled = true;
			expect(store.disabled).toBe(true);
			expect(store.state).toEqual({ ...NULL_FIELD.state, disabled: true });
		});

		it("is disabled by a disabled fieldset outside a Field", () => {
			expect(setup({}, { fieldset: { isNull: false, disabled: true } }).store.disabled).toBe(true);
			expect(setup({}, { fieldset: { isNull: false, disabled: false } }).store.disabled).toBe(
				false,
			);
		});

		it("takes its name from the field, else its own prop", () => {
			const { field, state } = fieldStandIn();
			const { store } = setup({ name: "own" }, { field });
			expect(store.name).toBe("own");
			expect(store.link.name).toBe("own");
			state.name = "field";
			expect(store.name).toBe("field");
			// The link reports the control's own name: the field derives its name from it.
			expect(store.link.name).toBe("own");
		});

		it("exposes the serialized value and filled state through the link", () => {
			const { store } = setup({ value: 3 });
			expect(store.field).toBe(NULL_FIELD);
			expect(store.link.value).toBe("3");
			expect(store.link.filled).toBe(true);
		});

		it("attaches its link to the field with itself as owner token", () => {
			const { field, release } = fieldStandIn();
			const { store, disconnect } = setup({}, { field, connect: true });
			expect(field.registerControl).toHaveBeenCalledOnce();
			expect(field.registerControl).toHaveBeenCalledWith(store.link, store.link);
			disconnect();
			expect(release).toHaveBeenCalledOnce();
			// Tearing down attaches nothing more.
			expect(field.registerControl).toHaveBeenCalledOnce();
		});

		it("reports a programmatic value change to the field with validation", () => {
			const { field } = fieldStandIn();
			const { props } = setup({ value: "a" }, { field, connect: true });
			expect(field.valueChanged).not.toHaveBeenCalled();
			props.value = "b";
			flushSync();
			expect(field.valueChanged).toHaveBeenCalledOnce();
			expect(field.valueChanged).toHaveBeenCalledWith("b", true);
			// A flush with no change reports nothing more.
			flushSync();
			expect(field.valueChanged).toHaveBeenCalledOnce();
			props.value = null;
			flushSync();
			expect(field.valueChanged).toHaveBeenLastCalledWith("", true);
		});

		it("does not report a change that serializes the same", () => {
			const { field } = fieldStandIn();
			const { props } = setup({ value: "5" }, { field, connect: true });
			props.value = 5;
			flushSync();
			expect(field.valueChanged).not.toHaveBeenCalled();
		});

		it("reports a user change once, after the flush", () => {
			const { field } = fieldStandIn();
			const { store } = setup({}, { field, connect: true });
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
			const { field } = fieldStandIn();
			const { store } = setup({}, { field, connect: true });
			store.adopt("typed");
			store.link.beginUserChange();
			flushSync();
			store.link.endUserChange(false);
			expect(field.valueChanged.mock.calls).toEqual([["typed", false]]);
		});

		it("does not report a reset as a programmatic change", () => {
			const { field } = fieldStandIn();
			const { store } = setup({ value: "typed", defaultValue: "a" }, { field, connect: true });
			store.reset();
			flushSync();
			expect(field.reset).toHaveBeenCalledWith("a");
			expect(field.valueChanged).not.toHaveBeenCalled();
		});
	});

	describe("in a FieldStore", () => {
		it("takes its value as the field's baseline, and makes the field dirty and validated", () => {
			const { field } = createField({
				props: {
					name: "f",
					validate: (value) => (value === "bad" ? "Bad" : null),
					validationMode: "onChange",
				},
				deps: { form: NULL_FORM, validitySource: NULL_VALIDITY_SOURCE },
			});
			const { store, props } = setup({ defaultValue: "a" }, { field });
			root(() => {
				field.connect();
				store.connect();
			});
			flushSync();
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

	describe("input", () => {
		it("proposes the text, then reports it once after applying it", () => {
			const { field } = textField();
			const order: string[] = [];
			field.valueChanged.mockImplementation(() => order.push("valueChanged"));
			const { store, props, onValueChange } = setup({}, { field, connect: true });
			track(() => order.push(`applied ${props.value ?? ""}`));
			expect(store.input("typed", INPUT, { prevented: false })).toBe(true);
			expect(onValueChange).toHaveBeenCalledOnce();
			expect(onValueChange.mock.calls[0]?.[0]).toBe("typed");
			expect(onValueChange.mock.calls[0]?.[1].reason).toBe(REASONS.none);
			expect(onValueChange.mock.calls[0]?.[1].event).toBe(INPUT);
			expect(props.value).toBe("typed");
			expect(order).toEqual(["applied ", "applied typed", "valueChanged"]);
			expect(field.valueChanged).toHaveBeenCalledWith("typed", true);
		});

		it("returns false and reports nothing when the change is canceled", () => {
			const { field } = textField();
			const { store, props } = setup(
				{
					value: "a",
					onValueChange: (_value: string, d: FieldControlChangeEventDetails<PlatformTypes>) =>
						d.cancel(),
				},
				{ field, connect: true },
			);
			expect(store.input("b", INPUT, { prevented: false })).toBe(false);
			expect(props.value).toBe("a");
			expect(field.valueChanged).not.toHaveBeenCalled();
		});

		it("changes the value of a prevented event without validating it", () => {
			const { field } = textField();
			const { store, props } = setup({}, { field, connect: true });
			expect(store.input("typed", INPUT, { prevented: true })).toBe(true);
			expect(props.value).toBe("typed");
			expect(field.valueChanged.mock.calls).toEqual([["typed", false]]);
		});

		it("refuses text while disabled, without onValueChange", () => {
			const { field } = textField();
			const { store, props, onValueChange } = setup(
				{ value: "a", disabled: true },
				{ field, connect: true },
			);
			expect(store.input("b", INPUT, { prevented: false })).toBe(false);
			expect(onValueChange).not.toHaveBeenCalled();
			expect(props.value).toBe("a");
			expect(field.valueChanged).not.toHaveBeenCalled();
		});

		it("proposes text equal to the value, unless the platform echoes writes", () => {
			const { field } = textField();
			const { store, onValueChange } = setup({ value: "a" }, { field, connect: true });
			expect(store.input("a", INPUT, { prevented: false })).toBe(true);
			expect(onValueChange).toHaveBeenCalledOnce();

			const echoing = setup(
				{ value: "a", onValueChange, echoesWrites: true },
				{ field, connect: true },
			);
			expect(echoing.store.input("a", INPUT, { prevented: false })).toBe(true);
			expect(onValueChange).toHaveBeenCalledOnce();
			expect(echoing.store.input("b", INPUT, { prevented: false })).toBe(true);
			expect(onValueChange).toHaveBeenCalledTimes(2);
			expect(echoing.props.value).toBe("b");
		});
	});

	describe("focusIn", () => {
		it("focuses the field with its focus owner, unless the control is disabled", () => {
			const { field } = textField();
			const { store, props } = setup({}, { field });
			store.focusIn();
			expect(field.focus).toHaveBeenCalledWith(store.link);
			expect(field.focus).toHaveBeenCalledOnce();
			props.disabled = true;
			store.focusIn();
			expect(field.focus).toHaveBeenCalledOnce();
		});
	});

	describe("focusOut", () => {
		it("touches and blurs the field, and validates only in onBlur mode", () => {
			const { field, scheduler } = textField();
			const { store } = setup({}, { field });
			store.focusOut("text");
			expect(field.setTouched).toHaveBeenCalledWith(true);
			expect(field.blur).toHaveBeenCalledWith(store.link);
			expect(field.commit).not.toHaveBeenCalled();
			expect(scheduler.pending.microtasks).toBe(0);
		});

		it("validates the text in onBlur mode, and a value normalised after it", () => {
			const { field, scheduler } = textField({ validationMode: "onBlur" });
			const { store, props } = setup({ value: " a " }, { field });
			const values = track(() => props.value);
			store.focusOut(" a ");
			expect(field.commit.mock.calls).toEqual([[" a "]]);
			props.value = "a";
			scheduler.runMicrotasks();
			// The value a blur handler normalised was applied before it was read.
			expect(values.runs).toEqual([" a ", "a"]);
			expect(field.commit.mock.calls).toEqual([[" a "], ["a"]]);
		});

		it("does not validate again for an unchanged value or one back at the initial value", () => {
			const { field, scheduler } = textField({
				validationMode: "onBlur",
				validityData: { initialValue: "" },
			});
			const { store, props } = setup({ value: "typed" }, { field });
			store.focusOut("typed");
			scheduler.runMicrotasks();
			expect(field.commit.mock.calls).toEqual([["typed"]]);
			store.focusOut("typed");
			props.value = "";
			scheduler.runMicrotasks();
			expect(field.commit.mock.calls).toEqual([["typed"], ["typed"]]);
		});

		it("does not run its later validation once the control is gone", () => {
			const { field, scheduler } = textField({ validationMode: "onBlur" });
			const { store, props, disconnect } = setup({ value: " a " }, { field, connect: true });
			store.focusOut(" a ");
			props.value = "a";
			disconnect();
			flushSync();
			scheduler.runMicrotasks();
			expect(field.commit.mock.calls).toEqual([[" a "]]);
		});
	});

	describe("enter", () => {
		it("touches and validates the text now outside its field's form", () => {
			const { field, scheduler } = textField();
			const { store } = setup({}, { field });
			store.enter(() => "now", { prevented: false, form: null });
			expect(field.setTouched).toHaveBeenCalledWith(true);
			expect(field.commit.mock.calls).toEqual([["now"]]);
			store.enter(() => "other", { prevented: false, form: {} });
			expect(field.commit.mock.calls).toEqual([["now"], ["other"]]);
			expect(scheduler.pending.timeouts).toBe(0);
		});

		it("validates the text it reads later in its field's form, unless the form submitted", () => {
			const { field, formElement, formState, scheduler } = textField();
			const { store } = setup({}, { field, connect: true });
			let text = "first";
			store.enter(() => text, { prevented: false, form: formElement });
			expect(field.setTouched).toHaveBeenCalledWith(true);
			expect(field.commit).not.toHaveBeenCalled();
			text = "latest";
			scheduler.advance(0);
			expect(field.commit.mock.calls).toEqual([["latest"]]);

			store.enter(() => text, { prevented: false, form: formElement });
			formState.submitCount += 1;
			scheduler.advance(0);
			expect(field.commit).toHaveBeenCalledOnce();
		});

		it("restarts a pending fallback, validates a prevented Enter now, and stops at teardown", () => {
			const { field, formElement, scheduler } = textField();
			const { store, disconnect } = setup({}, { field, connect: true });
			store.enter(() => "a", { prevented: false, form: formElement });
			store.enter(() => "b", { prevented: false, form: formElement });
			expect(scheduler.pending.timeouts).toBe(1);
			store.enter(() => "prevented", { prevented: true, form: formElement });
			expect(field.setTouched).toHaveBeenCalledTimes(3);
			expect(field.commit.mock.calls).toEqual([["prevented"]]);
			scheduler.advance(0);
			expect(field.commit.mock.calls).toEqual([["prevented"], ["b"]]);

			store.enter(() => "c", { prevented: false, form: formElement });
			disconnect();
			scheduler.advance(0);
			expect(field.commit.mock.calls).toEqual([["prevented"], ["b"]]);
		});
	});
});
