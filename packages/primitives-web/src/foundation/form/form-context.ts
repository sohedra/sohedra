// The form contexts a control reads, typed for the web, and their null values. Core never reads a
// context. Form sets the form's, Field.Root the field's, Field.Root and Field.Item the labelable's,
// Field.Item the item's, and Fieldset.Root sets and reads the fieldset's.
import type { FieldsetStore } from "@sohedra/primitives-core/fieldset";
import {
	type FieldItemView,
	type FieldRootView,
	type FormView,
	type LabelableView,
	NULL_FIELD as CORE_NULL_FIELD,
	NULL_FORM as CORE_NULL_FORM,
} from "@sohedra/primitives-core/foundation/form";
import { defineContext } from "@sohedra/primitives-core/foundation/kernel";

import type { WebTypes } from "../kernel/index.js";

export {
	NULL_FIELD_ITEM,
	NULL_FIELDSET,
	NULL_LABELABLE,
} from "@sohedra/primitives-core/foundation/form";

/** The field a control sits in: Field.Root sets its store. */
export const FieldRootContext = defineContext<FieldRootView<WebTypes>>("Field.Root");

/** The labelable a control sits in: Field.Root and Field.Item set their stores. */
export const LabelableContext = defineContext<LabelableView>("Field.Root");

/** The fieldset a part sits in: Fieldset.Root sets its store. */
export const FieldsetRootContext = defineContext<FieldsetStore>("Fieldset.Root");

/** The form a field belongs to: Form sets its store. */
export const FormContext = defineContext<FormView<WebTypes>>("Form");

/** The item a label, a description or a control sits in: Field.Item sets its store. */
export const FieldItemContext = defineContext<FieldItemView>("Field.Item");

/**
 * The field a control sees outside `Field.Root`. Core's null field is typed for any platform; it
 * holds no element and calls nothing, so it is the web's too.
 */
export const NULL_FIELD = CORE_NULL_FIELD as FieldRootView<WebTypes>;

/** The form a field sees outside `Form`: it holds no element. */
export const NULL_FORM = CORE_NULL_FORM as FormView<WebTypes>;
