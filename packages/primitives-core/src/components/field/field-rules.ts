import type {
	FieldItemView,
	FieldRootState,
	FieldRootView,
	FormErrors,
} from "../../foundation/form/index.js";
import type { FieldErrorEntry, FieldErrorMessage } from "./field-types.js";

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
 * The messages of Field.Error's `errors`, as the error shows them: one as text, several as a list,
 * none as `null`. Empty and missing messages are skipped.
 */
export function errorEntriesMessage(entries: readonly FieldErrorEntry[]): FieldErrorMessage {
	const messages: string[] = [];
	for (const entry of entries) {
		const message = typeof entry === "string" ? entry : entry?.message;
		if (message) {
			messages.push(message);
		}
	}
	return messages.length > 1 ? messages : (messages[0] ?? null);
}

/**
 * Whether the field shows an error to a Field.Error without `match`: a form error for its name, or
 * native invalidity, while it is enabled.
 */
export function showsFieldError(field: FieldRootView): boolean {
	return (
		!field.state.disabled &&
		(isFormError(getFormError(field.form.errors, field.name)) ||
			field.validityData.state.valid === false)
	);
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
