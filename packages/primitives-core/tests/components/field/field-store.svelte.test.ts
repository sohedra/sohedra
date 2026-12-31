// FieldStore on its own: its lenses over the props and its control, validity, touched and dirty,
// value changes and resets, the control it attaches, the inputs it registers, and focus.

import { flushSync } from "svelte";
import { describe, expect, it, vi } from "vitest";

import { DEFAULT_VALIDITY_STATE } from "../../../src/foundation/form/index.js";
import { root } from "../../kit/kit-effects.svelte.js";
import { controlStandIn, createField, type FieldOptions } from "../../kit/kit-form.svelte.js";

/** The store as Field.Root builds it, in a form stand-in; connected when `options.connect`. */
function setup(options: FieldOptions = {}) {
	return createField(options);
}

// Not a plain object, so `$state` keeps its identity (as with a real element).
class FakeElement {}

class Country {
	readonly code: string;

	constructor(code: string) {
		this.code = code;
	}
}

describe("FieldStore", () => {
	it("applies the defaults", () => {
		const { field } = setup();
		expect(field.isNull).toBe(false);
		expect(field.state).toEqual({
			disabled: false,
			touched: false,
			dirty: false,
			valid: null,
			filled: false,
			focused: false,
		});
		expect(field.name).toBeUndefined();
		expect(field.validationMode).toBe("onSubmit");
		expect(field.validationDebounceTime).toBe(0);
		expect(field.invalid).toBe(false);
		expect(field.controlElement).toBeNull();
		expect(field.getValue()).toBeUndefined();
	});

	it("is disabled by its fieldset or its own prop", () => {
		const fieldset = $state({ isNull: false, disabled: false });
		const { props, field } = setup({ fieldset });
		expect(field.disabled).toBe(false);
		fieldset.disabled = true;
		expect(field.disabled).toBe(true);
		expect(field.state.disabled).toBe(true);
		fieldset.disabled = false;
		props.disabled = true;
		expect(field.disabled).toBe(true);
	});

	it("takes its name from its prop, else from the active control", () => {
		const { props, field } = setup();
		const control = controlStandIn({ name: "own" });
		field.registerControl({}, control);
		expect(field.name).toBe("own");
		control.disabled = true;
		expect(field.name).toBeUndefined();
		control.disabled = false;
		props.name = "field";
		expect(field.name).toBe("field");
	});

	it("is filled when its control is, even while the control is disabled", () => {
		const { field } = setup();
		const control = controlStandIn({ filled: true, disabled: true });
		field.registerControl({}, control);
		expect(field.filled).toBe(true);
	});

	it("exposes the active control's value and element", () => {
		const { field } = setup();
		const element = new FakeElement() as unknown as HTMLElement;
		const control = controlStandIn({ value: "v", element });
		field.registerControl({}, control);
		expect(field.getValue()).toBe("v");
		expect(field.controlElement).toBe(element);
		control.disabled = true;
		expect(field.getValue()).toBeUndefined();
		expect(field.controlElement).toBeNull();
	});

	describe("validity", () => {
		it("stays invalid through the invalid prop, even while disabled", () => {
			const { props, field } = setup({ props: { invalid: true, disabled: true } });
			expect(field.invalid).toBe(true);
			expect(field.valid).toBe(false);
			expect(field.combinedValidityData.state.valid).toBe(false);
			props.invalid = false;
			expect(field.valid).toBeNull();
		});

		it("suppresses computed validity while disabled", async () => {
			const { props, field } = setup({ props: { validate: () => "Bad" } });
			await field.commit("x");
			expect(field.validityData.state.valid).toBe(false);
			expect(field.valid).toBe(false);
			props.disabled = true;
			expect(field.valid).toBeNull();
			expect(field.state.valid).toBeNull();
			props.disabled = false;
			expect(field.valid).toBe(false);
		});

		it("combines validity data with the external invalid state", async () => {
			const { props, field } = setup();
			await field.commit("x");
			expect(field.combinedValidityData.state.valid).toBe(true);
			props.invalid = true;
			expect(field.combinedValidityData.state.valid).toBe(false);
			expect(field.combinedValidityData.value).toBe("x");
		});
	});

	describe("validate", () => {
		it("marks the field dirty and validates the active control's value", () => {
			const validate = vi.fn(() => null);
			const { field, source } = setup({ props: { validate } });
			source.read.mockReturnValue({
				state: { ...DEFAULT_VALIDITY_STATE, valid: false, valueMissing: true },
				message: "Required",
				willValidate: true,
			});
			const control = controlStandIn({ value: "" });
			field.registerControl({}, control);
			expect(field.markedDirty).toBe(false);
			field.validate();
			expect(field.markedDirty).toBe(true);
			// valueMissing now counts, since the field is marked dirty.
			expect(field.validityData.state.valueMissing).toBe(true);
			expect(field.validityData.value).toBe("");
		});

		it("validates the last validated value without a control", async () => {
			const validate = vi.fn(() => null);
			const { field } = setup({ props: { validate } });
			await field.commit("last");
			field.validate();
			expect(validate).toHaveBeenLastCalledWith("last", { other: 1 });
		});

		it("hands the validator a plain snapshot of a reactive value, never the $state proxy", () => {
			let received: unknown;
			const validate = vi.fn((value: unknown) => {
				received = value;
				return null;
			});
			const { field } = setup({ props: { validate } });
			// The control is `$state`, so this array is a deep proxy.
			const control = controlStandIn({ value: ["a", "b"] });
			field.registerControl({}, control);

			field.validate();

			expect(received).toEqual(["a", "b"]);
			expect(() => structuredClone(received)).not.toThrow();
			(received as string[]).push("c");
			expect(control.value).toEqual(["a", "b"]);
		});

		it("depends on nothing it reads when a user's effect calls it", () => {
			const validate = vi.fn(() => null);
			const { field } = setup({ props: { validate } });
			const control = controlStandIn({ value: "a" });
			field.registerControl({}, control);
			let runs = 0;
			root(() => {
				// A user's effect that validates the field once.
				$effect(() => {
					runs += 1;
					field.validate();
				});
			});
			flushSync();

			control.value = "b";
			field.setTouched(true);
			flushSync();

			expect(runs).toBe(1);
		});

		it("hands the validator a class instance value itself", () => {
			const country = new Country("US");
			let received: unknown;
			const validate = vi.fn((value: unknown) => {
				received = value;
				return null;
			});
			const { field } = setup({ props: { validate } });
			field.registerControl({}, controlStandIn({ value: country }));

			field.validate();

			expect(received).toBe(country);
		});
	});

	describe("touched and dirty", () => {
		it("tracks touched locally, or follows the touched prop", () => {
			const { props, field } = setup();
			field.setTouched(true);
			expect(field.touched).toBe(true);
			props.touched = false;
			expect(field.touched).toBe(false);
			field.setTouched(true);
			expect(field.touched).toBe(false);
			props.touched = undefined;
			// The local value survives being controlled.
			expect(field.touched).toBe(true);
		});

		it("tracks dirty locally, or follows the dirty prop", () => {
			const { props, field } = setup();
			field.setDirty(true);
			expect(field.dirty).toBe(true);
			props.dirty = false;
			expect(field.dirty).toBe(false);
			field.setDirty(true);
			expect(field.dirty).toBe(false);
			expect(field.state.dirty).toBe(false);
		});

		it("marks dirty from the dirty prop at construction and as it changes", () => {
			const { props, field } = setup({ props: { dirty: true } });
			expect(field.markedDirty).toBe(true);
			root(() => field.connect());
			flushSync();
			props.dirty = false;
			flushSync();
			expect(field.markedDirty).toBe(false);
			props.dirty = true;
			flushSync();
			expect(field.markedDirty).toBe(true);
			// Uncontrolled again: the last value stays.
			props.dirty = undefined;
			flushSync();
			expect(field.markedDirty).toBe(true);
		});

		it("marks the field dirty for good on an uncontrolled dirty change", () => {
			const { field } = setup();
			field.valueChanged("x", false);
			expect(field.markedDirty).toBe(true);
			field.valueChanged("", false);
			expect(field.dirty).toBe(false);
			expect(field.markedDirty).toBe(true);
		});
	});

	describe("valueChanged", () => {
		it("updates dirty against the initial value without validating", () => {
			const validate = vi.fn(() => null);
			const { field, form } = setup({
				props: { validate, validationMode: "onChange" },
				connect: true,
			});
			field.registerControl({}, controlStandIn({ value: "x" }));
			flushSync();
			field.valueChanged("y", false);
			expect(field.dirty).toBe(true);
			field.valueChanged("x", false);
			expect(field.dirty).toBe(false);
			expect(validate).not.toHaveBeenCalled();
			expect(form.clearErrors).not.toHaveBeenCalled();
		});

		it("compares with an empty string while there is no initial value", () => {
			const { field } = setup();
			field.valueChanged("", false);
			expect(field.dirty).toBe(false);
			field.valueChanged("a", false);
			expect(field.dirty).toBe(true);
		});
	});

	describe("reset", () => {
		it("restores neutral validity, keeps the baseline and touched, and drops pending work", async () => {
			const validate = vi.fn(() => "Bad");
			const { field, form, source, scheduler } = setup({
				props: { name: "f", validate, validationMode: "onChange", validationDebounceTime: 100 },
				connect: true,
			});
			field.registerControl({}, controlStandIn({ value: "init" }));
			flushSync();
			await field.commit("bad");
			field.setTouched(true);
			field.valueChanged("worse", true);
			expect(field.validityData.state.valid).toBe(false);
			expect(field.markedDirty).toBe(true);
			expect(field.dirty).toBe(true);
			validate.mockClear();
			source.clearCustomError.mockClear();

			field.reset("init");
			expect(field.validityData).toEqual({
				state: DEFAULT_VALIDITY_STATE,
				error: "",
				errors: [],
				value: "init",
				initialValue: "init",
			});
			expect(field.valid).toBeNull();
			expect(field.markedDirty).toBe(false);
			expect(field.dirty).toBe(false);
			expect(field.touched).toBe(true);
			expect(form.clearErrors).toHaveBeenLastCalledWith("f");
			expect(source.clearCustomError).toHaveBeenCalledOnce();

			scheduler.advance(100);
			expect(validate).not.toHaveBeenCalled();
		});

		it("is dirty after a reset to a value other than the baseline", () => {
			const { field } = setup({ connect: true });
			field.registerControl({}, controlStandIn({ value: "init" }));
			flushSync();
			field.reset("other");
			expect(field.dirty).toBe(true);
		});

		it("restores markedDirty to the dirty prop", () => {
			const { field } = setup({ props: { dirty: true } });
			field.reset("");
			expect(field.markedDirty).toBe(true);
		});

		it("drops an in-flight async result", async () => {
			let resolve!: (value: string) => void;
			const validate = vi.fn(() => new Promise<string>((r) => (resolve = r)));
			const { field } = setup({ props: { validate } });
			const done = field.commit("x");
			field.reset("");
			resolve("Late");
			await done;
			expect(field.validityData.state).toBe(DEFAULT_VALIDITY_STATE);
		});
	});

	describe("control attachment", () => {
		it("is owned by the newest attachment; a stale release is ignored", () => {
			const { field } = setup();
			const releaseA = field.registerControl({}, controlStandIn({ name: "a" }));
			const releaseB = field.registerControl({}, controlStandIn({ name: "b" }));
			expect(field.name).toBe("b");
			releaseA();
			expect(field.name).toBe("b");
			releaseB();
			expect(field.name).toBeUndefined();
		});

		it("captures the initial value once, from the first active control", () => {
			const { field } = setup({ connect: true });
			const first = controlStandIn({ value: "a" });
			const release = field.registerControl({}, first);
			flushSync();
			expect(field.validityData.initialValue).toBe("a");

			first.value = "changed";
			flushSync();
			expect(field.validityData.initialValue).toBe("a");

			release();
			flushSync();
			field.registerControl({}, controlStandIn({ value: "b" }));
			flushSync();
			expect(field.validityData.initialValue).toBe("a");
		});

		it("does not capture the initial value from a disabled control", () => {
			const { field } = setup({ connect: true });
			const control = controlStandIn({ value: "a", disabled: true });
			field.registerControl({}, control);
			flushSync();
			expect(field.validityData.initialValue).toBeNull();
			control.value = "b";
			control.disabled = false;
			flushSync();
			expect(field.validityData.initialValue).toBe("b");
		});

		describe("pending validation", () => {
			const debounced = () =>
				setup({
					props: {
						validate: vi.fn(() => null),
						validationMode: "onChange",
						validationDebounceTime: 100,
					},
					connect: true,
				});

			it("is dropped when the active control changes", () => {
				const { props, field, scheduler } = debounced();
				field.registerControl({}, controlStandIn({ value: "a" }));
				flushSync();
				field.valueChanged("x", true);
				field.registerControl({}, controlStandIn({ value: "b" }));
				flushSync();
				scheduler.advance(100);
				expect(props.validate).not.toHaveBeenCalled();
			});

			it("is dropped when the active control detaches", () => {
				const { props, field, scheduler } = debounced();
				const release = field.registerControl({}, controlStandIn({ value: "a" }));
				flushSync();
				field.valueChanged("x", true);
				release();
				flushSync();
				scheduler.advance(100);
				expect(props.validate).not.toHaveBeenCalled();
			});

			it("is kept on the first attachment", () => {
				const { props, field, scheduler } = debounced();
				field.valueChanged("x", true);
				field.registerControl({}, controlStandIn({ value: "a" }));
				flushSync();
				scheduler.advance(100);
				expect(props.validate).toHaveBeenCalledOnce();
				expect(props.validate).toHaveBeenCalledWith("x", { other: 1 });
				// Nothing else is pending.
				scheduler.advance(100);
				expect(props.validate).toHaveBeenCalledOnce();
			});

			it("is dropped when the field is destroyed", () => {
				const { props, field, scheduler, disconnect } = debounced();
				field.valueChanged("x", true);
				disconnect();
				scheduler.advance(100);
				expect(props.validate).not.toHaveBeenCalled();
			});
		});
	});

	describe("inputs", () => {
		it("reads only the active control's inputs, so an outgoing control doesn't count", () => {
			const { field } = setup();
			const a = controlStandIn();
			const b = controlStandIn();
			const inputA = {} as HTMLInputElement;
			const inputB = {} as HTMLInputElement;
			const unregisterA = field.registerInput(a, inputA);
			const unregisterB = field.registerInput(b, inputB);
			expect([...field.inputs]).toEqual([]);

			field.registerControl(a, a);
			expect([...field.inputs]).toEqual([inputA]);

			// A replacement attaches before the outgoing control tears down (an outro).
			field.registerControl(b, b);
			expect([...field.inputs]).toEqual([inputB]);

			unregisterA();
			unregisterB();
			expect([...field.inputs]).toEqual([]);
		});

		it("answers the representative input's focus target", () => {
			const { field, source } = setup();
			const group = controlStandIn({ value: [] });
			const inputA = {} as HTMLInputElement;
			const inputB = {} as HTMLInputElement;
			const rootA = new FakeElement();
			const rootB = new FakeElement();
			field.registerControl(group, group);
			field.registerInput(group, inputA, { value: "a", control: rootA });
			field.registerInput(group, inputB, { value: "b", control: rootB });

			expect(field.inputControl()).toBe(null);
			Object.assign(source, { representative: () => inputB });
			expect(field.inputControl()).toBe(rootB);
		});

		it("keeps a re-registered input when the earlier registration is released late", () => {
			const { field } = setup();
			const group = controlStandIn({ value: [] });
			const input = {} as HTMLInputElement;
			field.registerControl(group, group);
			const releaseFirst = field.registerInput(group, input, { value: "a" });
			field.registerInput(group, input, { value: "b" });
			releaseFirst();
			expect([...field.submittedInputValues(group)]).toEqual(["b"]);
			expect([...field.inputs]).toEqual([input]);
		});
	});

	describe("focus", () => {
		it("is focused while its owner holds focus", () => {
			const { field } = setup();
			const a = {};
			const b = {};
			field.focus(a);
			expect(field.focused).toBe(true);
			expect(field.state.focused).toBe(true);
			field.blur(b);
			expect(field.focused).toBe(true);
			field.blur(a);
			expect(field.focused).toBe(false);
		});

		it("ignores a blur from a control that lost focus ownership", () => {
			const { field } = setup();
			const a = {};
			const b = {};
			field.focus(a);
			field.focus(b);
			field.blur(a);
			expect(field.focused).toBe(true);
			field.blur(b);
			expect(field.focused).toBe(false);
		});
	});
});
