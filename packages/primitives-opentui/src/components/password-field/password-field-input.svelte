<!--
  @component
  The password itself, which shows as bullets while it is hidden. Renders an `<input>` element.
-->
<script lang="ts">
	import { bound, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { PasswordFieldInputStore } from "@sohedra/primitives-core/password-field";
	import { useRenderer } from "@sohedra/svelte-opentui";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import type { PressEvent } from "../../foundation/button/index.js";
	import {
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import { attachmentProps, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
	import { maskText } from "./password-field-mask.js";
	import type { PasswordFieldInputProps } from "./password-field-types.js";

	// 1. Props
	let {
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		required = false,
		ref = $bindable(null),
		...rest
	}: PasswordFieldInputProps = $props();

	// 2. Store and context
	const form = FormContext.current();
	const passwordField = PasswordFieldRootContext.get("PasswordField.Input");
	const input = new PasswordFieldInputStore<OpenTUITypes>(
		() => ({
			id: undefined,
			name,
			defaultValue,
			onValueChange,
			autoComplete: undefined,
		}),
		{
			root: passwordField,
			value: bound(
				() => value,
				(next) => (value = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			labelable: LabelableContext.current(),
		},
	);
	input.connect();

	// 3. Shared behaviours
	const textControl = useFieldValueControl(input.control, () => ({ required }));

	// 4. Own wiring
	const attachments = attachmentProps(
		(element: OpenTUIElement) => {
			untrack(input.attached);
			const releases = [
				// Boundary: a form of this package hands over what asked for the submit.
				form.events.on("submit", (event) =>
					passwordField.formSubmit(event as PressEvent | undefined),
				),
				form.events.on("reset", passwordField.formReset),
			];
			// The toggle knows by it that the input has focus.
			watch(
				() => rest.id,
				() => passwordField.renderedInputId.claim({}, element.renderable!.id),
			);
			return () => releases.forEach((release) => release());
		},
		maskText(() => input.type === "password", useRenderer()),
	);
</script>

<Part
	tag="input"
	bind:ref
	state={input.state}
	{...textControl.props}
	{...attachments}
	user={rest}
	after={input.type === "password" ? { selectable: false } : undefined}
/>
