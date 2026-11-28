import type {
	FormActions,
	FormProps,
	FormState,
	FormSubmitEventDetails,
	FormSubmitEventReason,
	FormValidationMode,
} from "./form-types.js";
import FormComponent from "./form.svelte";

/** A native form element with consolidated error handling. Renders a `<form>` element. */
export const Form: typeof FormComponent = FormComponent;
export declare namespace Form {
	// oxlint-disable-next-line typescript/no-explicit-any
	export type Props<FormValues extends Record<string, any> = Record<string, any>> =
		FormProps<FormValues>;
	export type State = FormState;
	export type Actions = FormActions;
	export type ValidationMode = FormValidationMode;
	export type SubmitEventReason = FormSubmitEventReason;
	export type SubmitEventDetails = FormSubmitEventDetails;
	// oxlint-disable-next-line typescript/no-explicit-any
	export type Values<FormValues extends Record<string, any> = Record<string, any>> = FormValues;
}
