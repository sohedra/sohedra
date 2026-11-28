import type {
	FieldControlLink,
	FieldRootView,
	LabelableControlId,
	LabelableView,
} from "@sohedra/primitives-core/foundation/form";
import type { Attachment } from "svelte/attachments";

import { attachmentProps, type Props, type WebTypes } from "../kernel/index.js";
import { attachFieldInput } from "./form-field-input.js";
import { attachFocusTarget } from "./form-focus-target.js";
import { onFormReset } from "./form-reset.js";
import { fieldValidationProps } from "./form-validation-props.js";

/** What the wiring reads of a control that holds a value in a Field (Field.Control). */
export interface FieldValueControlView {
	readonly field: FieldRootView<WebTypes>;
	readonly link: FieldControlLink<WebTypes>;
	/** The labelable the control is in. */
	readonly labelable: LabelableView;
	/** The control's id in its labelable. */
	readonly controlId: LabelableControlId;
	readonly disabled: boolean;
	/** A form reset: back to the default without the change callback. */
	reset(): void;
}

/** What `useFieldValueControl` returns. */
export interface FieldValueControl {
	/**
	 * The control's id: its labelable's, the `id` prop or the default. A value, so the part writes
	 * it where the server HTML has it: before the part's own attributes.
	 */
	readonly id: string;
	/**
	 * For the control's element: its `aria-labelledby` and, as attachments inside, its native
	 * input for the field's validity, the element a form focuses, and the native form reset.
	 */
	readonly props: Props;
	/** For `Part`'s `after`: the field's descriptions and `aria-invalid`, after the user's own. */
	readonly after: (merged: Props) => Props;
}

/**
 * A control that holds a value in a Field (Field.Control): its id and label, its native input
 * registered with the field, the element a form focuses, and the native form reset, which
 * restores the default without the change callback.
 */
export function useFieldValueControl(store: FieldValueControlView): FieldValueControl {
	const { field, labelable, controlId } = store;
	const attachReset: Attachment<HTMLElement> = (element) => onFormReset(element, store.reset);
	const attachments = attachmentProps(
		attachFocusTarget(store.link),
		attachFieldInput(field, store.link),
		attachReset,
	);

	return {
		get id() {
			return controlId.value;
		},
		get props() {
			return { "aria-labelledby": labelable.labelId, ...attachments };
		},
		after: fieldValidationProps(field, labelable, store),
	};
}
