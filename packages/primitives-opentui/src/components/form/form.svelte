<!--
  @component
  A form with consolidated error handling. Renders a `<box>` element.

  Validate, submit and reset it from code with `bind:this`: `validate(fieldName?)`, `submit()` and
  `reset()`.
-->
<script lang="ts" generics="FormValues extends Record<string, any> = Record<string, any>">
	import { FormStore } from "@sohedra/primitives-core/form";

	import { FormContext } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import type { FormProps } from "./form-types.js";

	// 1. Props
	let {
		validationMode,
		errors,
		onFormSubmit,
		ref = $bindable(null),
		...rest
	}: FormProps<FormValues> = $props();

	// 2. Store and context
	const platform = usePlatform();
	const form = new FormStore<OpenTUITypes>(
		() => ({
			errors,
			validationMode,
			// Boundary: the app says what its fields' names and values are.
			onFormSubmit:
				onFormSubmit && ((values, details) => onFormSubmit(values as FormValues, details)),
		}),
		{ platform },
	);
	form.connect();
	FormContext.set(form);

	// 4. Own wiring
	/** Validates every field, or only the field named `fieldName`. */
	export function validate(fieldName?: string): void {
		form.validate(fieldName);
	}
	/** Submits the form: `onFormSubmit` gets the values if every field is valid. */
	export function submit(): void {
		form.requestSubmit(platform.events.none());
	}
	/** Puts every control back to its default. */
	export function reset(): void {
		form.reset();
	}

	const attachment = attachmentProps(form.attachElement);
</script>

<Part bind:ref state={form.state} {...attachment} user={rest} />
