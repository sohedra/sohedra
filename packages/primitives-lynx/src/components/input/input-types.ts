import type {
	FieldControlChangeEventReason,
	FieldControlState,
} from "@sohedra/primitives-core/field";

import type { FieldControlChangeEventDetails, FieldControlProps } from "../field/index.js";

/** The state of Input: the same as Field.Control's. */
export interface InputState extends FieldControlState {}

/** Why Input's value changed. */
export type InputChangeEventReason = FieldControlChangeEventReason;
/** The details of an Input value change: why and how, and `cancel()` to refuse it. */
export type InputChangeEventDetails = FieldControlChangeEventDetails;

/** The props of Input. */
export interface InputProps extends FieldControlProps {}
