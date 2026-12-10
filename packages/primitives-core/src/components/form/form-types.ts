import type { GenericEventDetails, PlatformTypes, REASONS } from "../../foundation/kernel/index.js";

/** Form's state: empty. */
export interface FormState {}

/** Why the form was submitted. */
export type FormSubmitEventReason = typeof REASONS.none;
/** The details of a submission: why and how it happened. */
export type FormSubmitEventDetails<T extends PlatformTypes> = GenericEventDetails<
	FormSubmitEventReason,
	{},
	T
>;
