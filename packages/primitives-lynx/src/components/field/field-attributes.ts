// Field's styling hooks on Lynx: the classes its parts render, and how state maps to them.
import type { FieldErrorState } from "@sohedra/primitives-core/field";
import type { FieldRootState } from "@sohedra/primitives-core/foundation/form";

import { FieldStateClasses, fieldValidityMapping } from "../../foundation/form/index.js";
import type { StateAttributesMapping } from "../../foundation/kernel/index.js";
import {
	TransitionStatusClasses,
	transitionStatusMapping,
} from "../../foundation/presence/index.js";

/** The classes Field.Root renders. */
export const FieldRootClasses = FieldStateClasses;
/** The classes Field.Label renders. */
export const FieldLabelClasses = FieldStateClasses;
/** The classes Field.Description renders. */
export const FieldDescriptionClasses = FieldStateClasses;
/** The classes Field.Control renders. */
export const FieldControlClasses = FieldStateClasses;
/** The classes Field.Item renders. */
export const FieldItemClasses = FieldStateClasses;
/** The classes Field.Error renders. */
export const FieldErrorClasses = {
	...FieldStateClasses,
	/** Present when the error message begins animating in. */
	startingStyle: TransitionStatusClasses.startingStyle,
	/** Present when the error message is animating out. */
	endingStyle: TransitionStatusClasses.endingStyle,
} as const;

/** Field state → classes: validity is absent until validated, then valid or invalid. */
export const fieldStateMapping: StateAttributesMapping<FieldRootState> = fieldValidityMapping;

/** Field.Error's state → classes: the field's validity, and its transition status. */
export const fieldErrorStateMapping: StateAttributesMapping<FieldErrorState> = {
	...fieldStateMapping,
	...transitionStatusMapping,
};
