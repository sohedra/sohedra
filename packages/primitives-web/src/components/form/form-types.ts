import type {
	FormState,
	FormSubmitEventDetails as PlatformFormSubmitEventDetails,
	FormSubmitEventReason,
} from "@sohedra/primitives-core/form";
import type { FormErrors, FormValidationMode } from "@sohedra/primitives-core/foundation/form";
import type { HTMLFormAttributes } from "svelte/elements";

import type { SohedraComponentProps, WebTypes } from "../../foundation/kernel/index.js";

export type { FormState, FormSubmitEventReason, FormValidationMode };

/** The details of a submission: why and how it happened. */
export type FormSubmitEventDetails = PlatformFormSubmitEventDetails<WebTypes>;

/** What `bind:this` on a Form exposes. */
export interface FormActions {
	/** Validates every field, or only the field named `fieldName`. */
	validate: (fieldName?: string) => void;
}

/** The props of Form. */
export interface FormProps<
	// `unknown` values would reject interfaces without an index signature.
	// oxlint-disable-next-line typescript/no-explicit-any
	FormValues extends Record<string, any> = Record<string, any>,
> extends SohedraComponentProps<HTMLFormAttributes, FormState, HTMLFormElement> {
	/**
	 * Determines when the form should be validated.
	 * The `validationMode` prop on `<Field.Root>` takes precedence over this.
	 *
	 * - `onSubmit` (default): validates the field when the form is submitted, afterwards fields will
	 *   re-validate on change.
	 * - `onBlur`: validates a field when it loses focus.
	 * - `onChange`: validates the field on every change to its value.
	 *
	 * @default 'onSubmit'
	 */
	validationMode?: FormValidationMode | undefined;
	/**
	 * Validation errors returned externally, typically after submission by a server or a form
	 * action. This should be an object where keys correspond to the `name` attribute on
	 * `<Field.Root>`, and values correspond to error(s) related to that field.
	 */
	errors?: FormErrors | undefined;
	/**
	 * Event handler called when the form is submitted.
	 * `preventDefault()` is called on the native submit event when used.
	 */
	onFormSubmit?:
		| ((formValues: FormValues, eventDetails: FormSubmitEventDetails) => void)
		| undefined;
}
