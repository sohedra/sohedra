// createLogicalValiditySource: a field's validity from what its control registers, on a platform
// without native constraints; and a FieldStore that validates with it.
import { describe, expect, it, vi } from "vitest";

import {
	createLogicalValiditySource,
	type InputRegistration,
	NULL_FORM,
} from "../../../src/foundation/form/index.js";
import { controlStandIn, createField, type FieldOptions } from "../../kit/kit-form.svelte.js";
import { element } from "../../kit/kit-stand-ins.js";

/** A source over inputs named by their place, and what it reads of them. */
function setup(...registrations: InputRegistration[]) {
	const inputs = registrations.map((registration, index) => {
		return [element(String(index)), registration] as const;
	});
	const source = createLogicalValiditySource(() => inputs);
	return {
		source,
		inputs,
		represents: () => inputs.findIndex(([input]) => input === source.representative!()),
	};
}

describe("createLogicalValiditySource", () => {
	it("reads nothing of a field without an enabled input", () => {
		expect(setup().source.read()).toBeNull();
		expect(setup({ disabled: true, missing: true }).source.read()).toBeNull();
	});

	it("reads a missing value, for which it has no words", () => {
		const native = setup({ missing: true }).source.read()!;
		expect(native.state).toMatchObject({ valueMissing: true, customError: false, valid: false });
		expect(native.message).toBe("");
		expect(setup({}).source.read()!.state.valid).toBe(true);
	});

	it("reads the rule a value breaks", () => {
		const native = setup({}, { mismatch: "patternMismatch" }).source.read()!;
		expect(native.state).toMatchObject({
			patternMismatch: true,
			valueMissing: false,
			valid: false,
		});
	});

	it("is represented by the first invalid enabled input, else the first enabled one", () => {
		expect(setup({ disabled: true, missing: true }, {}, { missing: true }).represents()).toBe(2);
		expect(setup({ disabled: true }, {}, {}).represents()).toBe(1);
	});

	it("keeps the field's message on the input that had it", () => {
		const { source, represents } = setup({}, {});
		source.setCustomError("Taken");
		expect(represents()).toBe(0);
		expect(source.read()).toMatchObject({ message: "Taken", state: { customError: true } });
		source.clearCustomError();
		expect(source.read()).toMatchObject({ message: "", state: { valid: true } });
	});

	it("submits an enabled input that isn't off", () => {
		const { source, inputs } = setup({}, { checked: true }, { checked: false }, { disabled: true });
		expect(inputs.map(([input]) => source.isSubmittable!(input))).toEqual([
			true,
			true,
			false,
			false,
		]);
		expect(source.isSubmittable!(element("other"))).toBe(false);
	});
});

describe("FieldStore over a logical validity source", () => {
	/** A field whose one control is required, and holds `text` once the test sets it. */
	function required(props: FieldOptions["props"] = {}) {
		const source = createLogicalValiditySource(() => made.field.registrations);
		const made = createField({ props, deps: { form: NULL_FORM, validitySource: source } });
		const control = controlStandIn();
		made.field.registerControl(control, control);
		made.field.registerInput(control, element("input"), {
			get missing() {
				return control.value === "";
			},
		});
		return { field: made.field, control };
	}

	it("is invalid once validated while its value is missing, and valid again with one", () => {
		const { field, control } = required();
		expect(field.valid).toBeNull();
		field.validate();
		expect(field.valid).toBe(false);
		expect(field.validityData).toMatchObject({ errors: [], state: { valueMissing: true } });
		control.value = "a";
		field.valueChanged("a", true);
		expect(field.valid).toBe(true);
	});

	it("shows the message of validate, and drops it as the user goes on", () => {
		const { field, control } = required({ validate: (value) => (value === "a" ? "Longer" : null) });
		control.value = "a";
		field.validate();
		expect(field.validityData.error).toBe("Longer");
		control.value = "ab";
		field.valueChanged("ab", true);
		expect(field.valid).toBe(true);
	});

	it("doesn't run validate on a missing value but in onChange mode, as the web doesn't", () => {
		const validate = vi.fn(() => "Too short");
		const { field } = required({ validate });
		field.validate();
		expect(validate).not.toHaveBeenCalled();
		expect(field.validityData).toMatchObject({ errors: [], state: { valueMissing: true } });
		const onChange = required({ validate, validationMode: "onChange" });
		onChange.field.validate();
		expect(onChange.field.validityData.error).toBe("Too short");
	});
});
