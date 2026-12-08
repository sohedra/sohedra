// Field's rules: the messages of `errors`, a name's form error and whether it is one, whether the
// field shows an error, the state of a part a Field.Item disables too, and the control a label
// press focuses.

import { describe, expect, it } from "vitest";

import {
	fieldItemPartState,
	errorEntriesMessage,
	getFormError,
	isFormError,
	labelFocusTargetId,
	showsFieldError,
} from "../../../src/components/field/index.js";
import {
	DEFAULT_FIELD_ROOT_STATE,
	DEFAULT_VALIDITY_STATE,
	type FieldRootView,
	type FormErrors,
	NULL_FIELD,
} from "../../../src/foundation/form/index.js";

describe("errorEntriesMessage", () => {
	it("gives one message as text, several as a list and none as null", () => {
		expect(errorEntriesMessage(["Taken"])).toBe("Taken");
		expect(errorEntriesMessage(["Taken", { message: "Too short" }])).toEqual([
			"Taken",
			"Too short",
		]);
		expect(errorEntriesMessage([])).toBeNull();
	});

	it("skips empty and missing messages", () => {
		expect(errorEntriesMessage(["", undefined, {}, { message: "" }])).toBeNull();
		expect(errorEntriesMessage([undefined, { message: "Taken" }, ""])).toBe("Taken");
	});
});

describe("getFormError", () => {
	it("returns the error under the field's name, or null without a name", () => {
		expect(getFormError({ email: "Taken" }, "email")).toBe("Taken");
		expect(getFormError({ email: "Taken" }, undefined)).toBeNull();
		expect(getFormError({ email: "Taken" }, "name")).toBeNull();
	});

	it("reads only an own property of the errors", () => {
		const errors = Object.create({ email: "Inherited" }) as Record<string, string>;
		expect(getFormError(errors, "email")).toBeNull();
		expect(getFormError({}, "toString")).toBeNull();
	});
});

describe("isFormError", () => {
	it.each([
		["Taken", true],
		[["Taken"], true],
		["", false],
		[[], false],
		[null, false],
		[undefined, false],
	] as [string | string[] | null | undefined, boolean][])(
		"%j is a form error: %j",
		(error, expected) => {
			expect(isFormError(error)).toBe(expected);
		},
	);
});

describe("showsFieldError", () => {
	interface Options {
		valid?: boolean | null;
		errors?: FormErrors;
		disabled?: boolean;
	}

	/** The null field named `email`, with this validity, form errors and disabled state. */
	function field(options: Options): FieldRootView {
		return {
			...NULL_FIELD,
			name: "email",
			state: { ...DEFAULT_FIELD_ROOT_STATE, disabled: options.disabled ?? false },
			validityData: {
				...NULL_FIELD.validityData,
				state: { ...DEFAULT_VALIDITY_STATE, valid: options.valid ?? null },
			},
			form: { ...NULL_FIELD.form, errors: options.errors ?? {} },
		};
	}

	it.each<{ name: string; options: Options; shows: boolean }>([
		{ name: "a valid field", options: {}, shows: false },
		{ name: "an invalid field", options: { valid: false }, shows: true },
		{ name: "a form error for its name", options: { errors: { email: "taken" } }, shows: true },
		{ name: "a form error for another name", options: { errors: { other: "x" } }, shows: false },
		{ name: "a disabled invalid field", options: { valid: false, disabled: true }, shows: false },
	])("answers $shows for $name", ({ options, shows }) => {
		expect(showsFieldError(field(options))).toBe(shows);
	});
});

describe("fieldItemPartState", () => {
	it("is the field's state, disabled when the field or the item is", () => {
		const field = { ...DEFAULT_FIELD_ROOT_STATE, touched: true };
		expect(fieldItemPartState(field, { disabled: false })).toEqual(field);
		expect(fieldItemPartState(field, { disabled: true })).toEqual({ ...field, disabled: true });
		expect(fieldItemPartState({ ...field, disabled: true }, { disabled: false }).disabled).toBe(
			true,
		);
	});
});

describe("labelFocusTargetId", () => {
	it.each([
		{ label: "a non-native label", nativeLabel: false, controlId: "control", expected: "control" },
		{ label: "a native label", nativeLabel: true, controlId: "control", expected: null },
		{ label: "a label without a control id", nativeLabel: false, controlId: null, expected: null },
		{
			label: "a label before a control registers",
			nativeLabel: false,
			controlId: undefined,
			expected: null,
		},
		{
			label: "a label with an empty control id",
			nativeLabel: false,
			controlId: "",
			expected: null,
		},
	])("is $expected for $label", ({ nativeLabel, controlId, expected }) => {
		expect(labelFocusTargetId(nativeLabel, controlId)).toBe(expected);
	});
});
