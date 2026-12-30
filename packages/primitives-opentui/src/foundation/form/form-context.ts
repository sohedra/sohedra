// The form contexts a control reads, typed for the terminal, with the null values a part outside a
// provider reads. Core never reads a context.
import type { FieldsetStore } from "@sohedra/primitives-core/fieldset";
import {
	type FieldItemView,
	type FieldRootView,
	type FieldsetView,
	type FormView,
	type LabelableView,
	NULL_FIELD,
	NULL_FIELD_ITEM,
	NULL_FIELDSET,
	NULL_FORM,
	NULL_LABELABLE,
} from "@sohedra/primitives-core/foundation/form";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { OpenTUITypes } from "../kernel/index.js";

/**
 * The field a control sits in: Field.Root sets its store. Outside one, core's null field, which holds
 * no element and so is the terminal's too.
 */
export const FieldRootContext = defineContext<FieldRootView<OpenTUITypes>>("Field.Root", {
	fallback: NULL_FIELD as FieldRootView<OpenTUITypes>,
});

/** The fieldset a part sits in: Fieldset.Root sets its store. */
export const FieldsetRootContext = defineContext<FieldsetStore, FieldsetView>("Fieldset.Root", {
	fallback: NULL_FIELDSET,
});

/** The fieldset around the closest portal: what the portal holds is drawn outside it. */
const LeftFieldsetContext = defineContext<FieldsetView>("Portal");

/** Called by a portal while it starts, for {@link useFieldsetButton} in what it holds. */
export function leaveFieldset(): void {
	LeftFieldsetContext.set(FieldsetRootContext.current());
}

/**
 * Whether a disabled fieldset disables the button that asks. As in a browser, it leaves alone a button
 * of a popup that opens from it. Call it while the button starts.
 */
export function useFieldsetButton(): { readonly disabled: boolean } {
	const fieldset = FieldsetRootContext.current();
	const left = LeftFieldsetContext.getOr(null);
	return {
		get disabled() {
			return fieldset !== left && fieldset.disabled;
		},
	};
}

/** The form a control belongs to: Form sets its store. Outside one, a form that does nothing. */
export const FormContext = defineContext<FormView<OpenTUITypes>>("Form", {
	fallback: NULL_FORM as FormView<OpenTUITypes>,
});

/** The item a label, a description or a control sits in: Field.Item sets its store. */
export const FieldItemContext = defineContext<FieldItemView>("Field.Item", {
	fallback: NULL_FIELD_ITEM,
});

/** The labelable a control and its label sit in: Field.Root and Field.Item set their stores. */
export const LabelableContext = defineContext<LabelableView>("Field.Root", {
	fallback: NULL_LABELABLE,
});
