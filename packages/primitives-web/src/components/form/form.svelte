<!--
  @component
  A native form element with consolidated error handling. Renders a `<form>` element.

  Validate imperatively with `bind:this` and `validate(fieldName?)`. An invalid submit is stopped in
  the capture phase: no bubbling submit listener (such as SvelteKit's `use:enhance`), and no
  capture listener added after Form's, sees it.
-->
<script lang="ts" generics="FormValues extends Record<string, any> = Record<string, any>">
	import { FormStore } from "@sohedra/primitives-core/form";
	import { callUser, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { Attachment } from "svelte/attachments";
	import type { EventHandler } from "svelte/elements";
	import { on } from "svelte/events";

	import { FormContext } from "../../foundation/form/index.js";
	import {
		createGenericEventDetails,
		Part,
		webPlatform,
		type WebTypes,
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
	const form = new FormStore<WebTypes>(() => ({ errors, validationMode }), {
		platform: webPlatform,
	});
	form.connect();
	FormContext.set(form);

	// 4. Own wiring
	/** Validates every field, or only the field named `fieldName`. */
	export function validate(fieldName?: string): void {
		form.validate(fieldName);
	}

	// Bubbling. The user's `onsubmit` merges to its right and runs first, before `onFormSubmit`.
	const onsubmit: EventHandler<SubmitEvent, HTMLFormElement> = (event) => {
		if (!onFormSubmit) {
			return;
		}
		event.preventDefault();
		callUser(
			onFormSubmit,
			form.getValues() as FormValues,
			createGenericEventDetails(REASONS.none, event),
		);
	};

	// An invalid submit is stopped in the capture phase with `stopImmediatePropagation()`, so no
	// bubbling listener and no capture listener added after this one posts it (a SvelteKit
	// `use:enhance` or remote form). A valid submit goes on untouched.
	const attachSubmit: Attachment<HTMLFormElement> = (element) => {
		const releaseElement = form.attachElement(element);
		const off = on(
			element,
			"submit",
			(event) => {
				if (event.target !== element || form.submit()) {
					return;
				}
				event.preventDefault();
				event.stopImmediatePropagation();
			},
			{ capture: true },
		);
		return () => {
			off();
			releaseElement();
		};
	};
</script>

<Part
	tag="form"
	bind:ref
	state={form.state}
	novalidate
	{onsubmit}
	{@attach attachSubmit}
	user={rest}
/>
