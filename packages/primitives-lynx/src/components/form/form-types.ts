import type {
	FormState,
	FormSubmitEventDetails as PlatformFormSubmitEventDetails,
	FormSubmitEventReason,
} from "@sohedra/primitives-core/form";
import type { FormErrors, FormValidationMode } from "@sohedra/primitives-core/foundation/form";
import type { LynxElements } from "@sohedra/svelte-lynx";

import type { LynxTypes, SohedraComponentProps } from "../../foundation/kernel/index.js";

export type { FormState, FormSubmitEventReason, FormValidationMode };

/** The details of a submission: why and how it happened. */
export type FormSubmitEventDetails = PlatformFormSubmitEventDetails<LynxTypes>;

/** What `bind:this` on a Form exposes. */
export interface FormActions {
	/** Validates every field, or only the field named `fieldName`. */
	validate: (fieldName?: string) => void;
	/** Submits the form, as a Button with `type="submit"` does. */
	submit: () => void;
	/** Puts every control back to its default, as a Button with `type="reset"` does. */
	reset: () => void;
}

/**
 * The props of Form. The keyboard's confirm key in a text field submits it, unless its first submit
 * button is disabled.
 */
export interface FormProps<
	// `unknown` values would reject interfaces without an index signature.
	// oxlint-disable-next-line typescript/no-explicit-any
	FormValues extends Record<string, any> = Record<string, any>,
> extends SohedraComponentProps<LynxElements["view"], FormState> {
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
	 * action. This should be an object where keys correspond to the `name` prop on
	 * `<Field.Root>`, and values correspond to error(s) related to that field.
	 */
	errors?: FormErrors | undefined;
	/**
	 * Event handler called when the form is submitted and every field is valid, with the values by
	 * field name.
	 */
	onFormSubmit?:
		| ((formValues: FormValues, eventDetails: FormSubmitEventDetails) => void)
		| undefined;
}
