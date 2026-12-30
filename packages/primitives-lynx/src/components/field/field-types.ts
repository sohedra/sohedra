import type {
	FieldControlChangeEventDetails as PlatformFieldControlChangeEventDetails,
	FieldControlChangeEventReason,
	FieldControlState,
	FieldControlValue,
	FieldDescriptionState,
	FieldErrorEntry,
	FieldErrorState,
	FieldItemState,
	FieldLabelState,
	FieldValidate,
	FieldValidityState,
} from "@sohedra/primitives-core/field";
import type {
	FieldRootState,
	FieldValidityData,
	FormValidationMode,
	ValidityFlag,
} from "@sohedra/primitives-core/foundation/form";
import type { LynxElements } from "@sohedra/svelte-lynx";
import type { Snippet } from "svelte";

import type { SohedraComponentProps, LynxTypes } from "../../foundation/kernel/index.js";

export type {
	FieldControlChangeEventReason,
	FieldControlState,
	FieldControlValue,
	FieldDescriptionState,
	FieldErrorEntry,
	FieldErrorState,
	FieldItemState,
	FieldLabelState,
	FieldRootState,
	FieldValidityData,
	FieldValidityState,
};

/** The details of a Field.Control value change: why and how, and `cancel()` to refuse it. */
export type FieldControlChangeEventDetails = PlatformFieldControlChangeEventDetails<LynxTypes>;

/** What `bind:this` on a Field.Root exposes. */
export interface FieldRootActions {
	/** Validates the field. */
	validate: () => void;
}

/** The props of Field.Root. */
export interface FieldRootProps extends SohedraComponentProps<
	LynxElements["view"],
	FieldRootState
> {
	/**
	 * Whether the component should ignore user interaction.
	 * Takes precedence over the `disabled` prop on the `<Field.Control>` component.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * Identifies the field when a form is submitted.
	 * Takes precedence over the `name` prop on the `<Field.Control>` component.
	 */
	name?: string | undefined;
	/**
	 * A function for custom validation. Return a string or an array of strings with the error
	 * message(s) if the value is invalid. Returning nothing, `null`, an empty string, or an empty
	 * array means the value is valid. Asynchronous functions are supported, but they do not prevent
	 * form submission when using `validationMode="onSubmit"`.
	 */
	validate?: FieldValidate | undefined;
	/**
	 * Determines when the field should be validated.
	 * This takes precedence over the `validationMode` prop on `<Form>`.
	 *
	 * - `onSubmit`: triggers validation when the form is submitted, and re-validates on change after
	 *   submission.
	 * - `onBlur`: triggers validation when the control loses focus.
	 * - `onChange`: triggers validation on every change to the control value.
	 *
	 * @default 'onSubmit'
	 */
	validationMode?: FormValidationMode | undefined;
	/**
	 * How long to wait between `validate` callbacks if `validationMode="onChange"` is used.
	 * Specified in milliseconds.
	 * @default 0
	 */
	validationDebounceTime?: number | undefined;
	/**
	 * Whether the field is invalid.
	 * Useful when the field state is controlled by an external library.
	 */
	invalid?: boolean | undefined;
	/**
	 * Whether the field's value has been changed from its initial value.
	 * Useful when the field state is controlled by an external library.
	 */
	dirty?: boolean | undefined;
	/**
	 * Whether the field has been touched.
	 * Useful when the field state is controlled by an external library.
	 */
	touched?: boolean | undefined;
}

/**
 * The props of Field.Label. A press on it presses its control, or gives a text field, a select or a
 * combobox the focus. A phone focuses no trigger, so there it opens the popup.
 */
export interface FieldLabelProps extends SohedraComponentProps<
	LynxElements["view"],
	FieldLabelState
> {}

/**
 * The props of Field.Control. Lynx has none of a browser's rules but `required`: use `validate`. For a
 * text of several lines, `render` a `<textarea>` and give `confirm-type={undefined}`: a phone's key then
 * starts a line in place of submitting the form.
 */
export interface FieldControlProps extends Omit<
	SohedraComponentProps<LynxElements["input"], FieldControlState>,
	"value" | "default-value"
> {
	/** Identifies the field when a form is submitted, unless `<Field.Root>` has a `name`. */
	name?: string | null | undefined;
	/**
	 * Whether a value must be given before a form submits.
	 * @default false
	 */
	required?: boolean | undefined;
	/**
	 * Whether the component should ignore user interaction.
	 * @default false
	 */
	disabled?: boolean | undefined;
	/**
	 * The value (`bind:value`). `null` clears it. `undefined` leaves the control uncontrolled: it
	 * keeps its current value.
	 */
	value?: FieldControlValue | undefined;
	/** The initial value, and the value a form reset restores. */
	defaultValue?: FieldControlValue | undefined;
	/**
	 * Event handler called when the user changes the value. `cancel()` keeps the old value.
	 */
	onValueChange?:
		| ((value: string, eventDetails: FieldControlChangeEventDetails) => void)
		| undefined;
}

/** The props of Field.Description. */
export interface FieldDescriptionProps extends SohedraComponentProps<
	LynxElements["view"],
	FieldDescriptionState
> {}

/**
 * The props of Field.Error, which is a text: its `children` are words, not elements. A missing value
 * has no message of its own, so say one: `<Field.Error match="valueMissing">Enter a name</Field.Error>`.
 */
export interface FieldErrorProps extends SohedraComponentProps<
	LynxElements["text"],
	FieldErrorState
> {
	/**
	 * Determines whether to show the error message according to the field's
	 * validity: `valueMissing` for `required`, `customError` for `validate`.
	 * Specifying `true` will always show the error message, and lets external libraries control
	 * the visibility.
	 */
	match?: boolean | ValidityFlag | undefined;
	/**
	 * Messages from outside the field, such as a form library's or the server's: strings, or objects
	 * with a `message`. When given, the error shows while there is at least one non-empty message,
	 * and animates in and out like the field's own errors. Several render on a line each. `match` is ignored while `errors` is given.
	 */
	errors?: readonly FieldErrorEntry[] | undefined;
}

/** The props of Field.Validity. */
export interface FieldValidityProps {
	/** Renders content from the field's validity state. */
	children: Snippet<[{ state: FieldValidityState }]>;
}

/** The props of Field.Item. */
export interface FieldItemProps extends SohedraComponentProps<
	LynxElements["view"],
	FieldItemState
> {
	/**
	 * Whether the wrapped control should ignore user interaction.
	 * The `disabled` prop on `<Field.Root>` takes precedence over this.
	 * @default false
	 */
	disabled?: boolean | undefined;
}
