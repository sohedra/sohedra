import type { FieldItemView, FieldRootState, FormErrors } from "../../foundation/form/index.js";

/** The form error for `name`, or `null`. Only an own property of `errors` counts. */
export function getFormError(
	errors: FormErrors,
	name: string | undefined,
): string | string[] | null {
	return name && Object.prototype.hasOwnProperty.call(errors, name) ? errors[name]! : null;
}

/** Whether `error` is a non-empty form error. */
export function isFormError(error: string | string[] | null | undefined): boolean {
	return Boolean(Array.isArray(error) ? error.length : error);
}

/**
 * The state of a part inside a Field.Item as well as a field (Field.Label, Field.Description): the
 * field's state, disabled also when the item is.
 */
export function fieldItemPartState(field: FieldRootState, item: FieldItemView): FieldRootState {
	return { ...field, disabled: field.disabled || item.disabled };
}

/**
 * The id of the control a press on Field.Label focuses itself: none for a native label, which the
 * browser points at its control, nor while no control has an id.
 */
export function labelFocusTargetId(
	nativeLabel: boolean,
	controlId: string | null | undefined,
): string | null {
	return nativeLabel || !controlId ? null : controlId;
}
