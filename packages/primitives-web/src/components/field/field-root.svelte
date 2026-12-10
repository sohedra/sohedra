<!--
  @component
  Groups all parts of the field. Renders a `<div>` element.

  Validate imperatively with `bind:this` and `validate()`.
-->
<script lang="ts">
	import { FieldStore, showsFieldError } from "@sohedra/primitives-core/field";
	import { LabelableStore } from "@sohedra/primitives-core/foundation/form";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldControlOwnerContext,
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
	} from "../../foundation/form/index.js";
	import { Part, webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import { createValiditySource } from "./field-root-validity.js";
	import type { FieldRootProps } from "./field-types.js";

	// 1. Props
	let {
		disabled,
		name,
		validate: validateProp,
		validationMode,
		validationDebounceTime,
		invalid,
		dirty,
		touched,
		ref = $bindable(null),
		...rest
	}: FieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const form = FormContext.current();
	const field: FieldStore<WebTypes> = new FieldStore<WebTypes>(
		() => ({
			disabled,
			name,
			validate: validateProp,
			validationMode,
			validationDebounceTime,
			invalid,
			dirty,
			touched,
		}),
		{
			fieldset: FieldsetRootContext.current(),
			form,
			// Boundary: the field's controls register `<input>` elements, and a Form's element is a
			// `<form>`.
			validitySource: createValiditySource(() => ({
				inputs: field.inputs as Iterable<HTMLInputElement>,
				formElement: form.element as HTMLFormElement | null,
			})),
			platform: webPlatform,
		},
	);
	field.connect();
	const labelable = new LabelableStore({
		defaultId: sohedraId(uid),
		parent: LabelableContext.current(),
		reserved: {
			label: sohedraId(uid, "label"),
			description: sohedraId(uid, "description"),
			error: sohedraId(uid, "error"),
		},
		expects: { description: () => true, error: () => showsFieldError(field) },
	});
	labelable.connect();
	LabelableContext.set(labelable);
	FieldRootContext.set(field);
	// A control in this field is its own, even inside another control's `render` snippet.
	FieldControlOwnerContext.set(null);

	// 4. Own wiring
	/** Validates the field. */
	export function validate(): void {
		field.validate();
	}
</script>

<Part tag="div" bind:ref state={field.state} attrs={fieldStateMapping} user={rest} />
