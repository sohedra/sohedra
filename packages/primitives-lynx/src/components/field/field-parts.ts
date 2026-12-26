import FieldControl from "./field-control.svelte";
import FieldDescription from "./field-description.svelte";
import FieldError from "./field-error.svelte";
import FieldItem from "./field-item.svelte";
import FieldLabel from "./field-label.svelte";
import FieldRoot from "./field-root.svelte";
import type {
	FieldControlChangeEventDetails,
	FieldControlChangeEventReason,
	FieldControlProps,
	FieldControlState,
	FieldDescriptionProps,
	FieldDescriptionState,
	FieldErrorProps,
	FieldErrorState,
	FieldItemProps,
	FieldItemState,
	FieldLabelProps,
	FieldLabelState,
	FieldRootActions,
	FieldRootProps,
	FieldRootState,
	FieldValidityData,
	FieldValidityProps,
	FieldValidityState,
} from "./field-types.js";
import FieldValidity from "./field-validity.svelte";

/** Groups all parts of the field. Renders a `<view>` element. */
export const Root = FieldRoot;
export declare namespace Root {
	export type Props = FieldRootProps;
	export type State = FieldRootState;
	export type Actions = FieldRootActions;
}

/**
 * An accessible label that is automatically associated with the field control. Renders a
 * `<view>` element.
 */
export const Label = FieldLabel;
export declare namespace Label {
	export type Props = FieldLabelProps;
	export type State = FieldLabelState;
}

/** An error message displayed if the field control fails validation. Renders a `<view>` element. */
export const Error = FieldError;
export declare namespace Error {
	export type Props = FieldErrorProps;
	export type State = FieldErrorState;
}

/** A paragraph with additional information about the field. Renders a `<view>` element. */
export const Description = FieldDescription;
export declare namespace Description {
	export type Props = FieldDescriptionProps;
	export type State = FieldDescriptionState;
}

/** The form control to label and validate. Renders an `<input>` element. */
export const Control = FieldControl;
export declare namespace Control {
	export type Props = FieldControlProps;
	export type State = FieldControlState;
	export type ChangeEventReason = FieldControlChangeEventReason;
	export type ChangeEventDetails = FieldControlChangeEventDetails;
}

/** Displays custom content based on the field's validity. Renders no element. */
export const Validity = FieldValidity;
export declare namespace Validity {
	export type Props = FieldValidityProps;
	export type State = FieldValidityState;
}

/**
 * Groups individual items in a checkbox group or radio group with a label and description.
 * Renders a `<view>` element.
 */
export const Item = FieldItem;
export declare namespace Item {
	export type Props = FieldItemProps;
	export type State = FieldItemState;
}

/** The field's validity data: its state, errors, value and initial value. */
export type ValidityData = FieldValidityData;
