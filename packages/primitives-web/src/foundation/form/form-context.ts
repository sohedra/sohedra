// The form contexts a control reads, typed for the web, with the null values a part outside a
// provider reads. Core never reads a context. Form sets the form's, Field.Root the field's, Field.Root and Field.Item the labelable's,
// Field.Item the item's, Fieldset.Root sets and reads the fieldset's, and PasswordField.Input its control's.
import type { FieldsetStore } from "@sohedra/primitives-core/fieldset";
import {
	type FieldItemView,
	type FieldRootState,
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

import type { WebTypes } from "../kernel/index.js";

/**
 * The null field on the web: core's is typed for any platform, holds no element and calls nothing,
 * so it is the web's too.
 */
export const NULL_WEB_FIELD = NULL_FIELD as FieldRootView<WebTypes>;

/** The field a control sits in: Field.Root sets its store. Outside one, the null field. */
export const FieldRootContext = defineContext<FieldRootView<WebTypes>>("Field.Root", {
	fallback: NULL_WEB_FIELD,
});

/** The labelable a control sits in: Field.Root and Field.Item set their stores. */
export const LabelableContext = defineContext<LabelableView>("Field.Root", {
	fallback: NULL_LABELABLE,
});

/** The fieldset a part sits in: Fieldset.Root sets its store. */
export const FieldsetRootContext = defineContext<FieldsetStore, FieldsetView>("Fieldset.Root", {
	fallback: NULL_FIELDSET,
});

/** The form a field belongs to: Form sets its store. Outside one, a form that holds no element. */
export const FormContext = defineContext<FormView<WebTypes>>("Form", {
	fallback: NULL_FORM as FormView<WebTypes>,
});

/** The item a label, a description or a control sits in: Field.Item sets its store. */
export const FieldItemContext = defineContext<FieldItemView>("Field.Item", {
	fallback: NULL_FIELD_ITEM,
});

/** What a control rendered as another text control's element reads of that owner. */
export interface FieldControlOwnerView {
	/** The owner's state, which the rendered control's `class` and `style` functions receive. */
	readonly state: FieldRootState;
}

/**
 * The text control a Field.Control renders for, as the element of PasswordField.Input's `render`:
 * the rendered control passes the owner's props through and registers nothing. Field.Root sets
 * `null`, so a separate Field in the snippet has its own controls.
 */
export const FieldControlOwnerContext = defineContext<FieldControlOwnerView | null>(
	"PasswordField.Input",
	{ fallback: null },
);
