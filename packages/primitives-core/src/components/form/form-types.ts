import type { FormErrors, FormValidationMode, FormValues } from "../../foundation/form/index.js";
import type {
	GenericEventDetails,
	PlatformTypes,
	REASONS,
	Platform,
} from "../../foundation/kernel/index.js";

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

/** The Form props the store reads. */
export interface FormStoreProps<T extends PlatformTypes = PlatformTypes> {
	/** Errors from outside, keyed by field name. */
	readonly errors: FormErrors | undefined;
	/** When the form's fields validate. */
	readonly validationMode: FormValidationMode | undefined;
	/** Called with the values of a valid submit that `requestSubmit` made. */
	readonly onFormSubmit?:
		| ((values: FormValues, details: FormSubmitEventDetails<T>) => void)
		| undefined;
}

/** What a form is given once, when it is built. */
export interface FormStoreDeps<T extends PlatformTypes> {
	/** The platform: document order and focus for the first invalid field. */
	readonly platform: Pick<Platform<T>, "order" | "focus">;
}
