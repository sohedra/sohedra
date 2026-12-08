import type { FieldRootState, FieldValidityData, FormValues } from "../../foundation/form/index.js";
import type { ChangeEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";
import type { TransitionStatus } from "../../foundation/presence/index.js";

/** A validator's result: messages, or nothing for a valid value. */
export type FieldValidateResult = string | string[] | null | void;

/** Field.Root's `validate` prop. */
export type FieldValidate = (
	value: unknown,
	formValues: FormValues,
) => FieldValidateResult | Promise<FieldValidateResult>;

/** A text control's value. `null` clears it; `undefined` leaves it uncontrolled. */
export type FieldControlValue = string | number | null;

/** Why Field.Control's value changed. */
export type FieldControlChangeEventReason = typeof REASONS.none;
/** The details of a Field.Control value change: why and how, and `cancel()` to refuse it. */
export type FieldControlChangeEventDetails<T extends PlatformTypes> = ChangeEventDetails<
	FieldControlChangeEventReason | T["reasons"],
	{},
	T
>;

/** The state of Field.Label: the field's, disabled also by its Field.Item. */
export interface FieldLabelState extends FieldRootState {}

/** The state of Field.Description: the field's, disabled also by its Field.Item. */
export interface FieldDescriptionState extends FieldRootState {}

/** The state of Field.Control: the field's, disabled also by its own prop. */
export interface FieldControlState extends FieldRootState {}

/** The state of Field.Error: the field's, and where its enter or exit transition is. */
export interface FieldErrorState extends FieldRootState {
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}

/** The message(s) an error shows: a string, or a list for several messages. */
export type FieldErrorMessage = string | string[] | null;

/**
 * One message Field.Error's `errors` takes: a string, or an object with a `message`, the shape form
 * libraries give. An empty or missing message is skipped.
 */
export type FieldErrorEntry = string | { readonly message?: string | undefined } | undefined;

/** The state of Field.Item: the field's, disabled also by its own prop. */
export interface FieldItemState extends FieldRootState {}

/** What Field.Validity's `children` receive: the field's validity, combined with its errors. */
export interface FieldValidityState extends Omit<FieldValidityData, "state"> {
	/** The validity state. */
	validity: FieldValidityData["state"];
	/** The transition status of the component. */
	transitionStatus: TransitionStatus;
}
