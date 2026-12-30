<!--
  @component
  The password itself. Renders an `<input>` element.
-->
<script lang="ts">
	import { bound } from "@sohedra/primitives-core/foundation/kernel";
	import { PasswordFieldInputStore } from "@sohedra/primitives-core/password-field";
	import { untrack } from "svelte";

	import {
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		Part,
		type LynxTypes,
		type Props,
	} from "../../foundation/kernel/index.js";
	import { passwordFieldStateMapping } from "./password-field-attributes.js";
	import { PasswordFieldRootContext } from "./password-field-context.js";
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
	const input = new PasswordFieldInputStore<LynxTypes>(
		() => ({
			id: undefined,
			name: name ?? undefined,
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
	const textControl = useFieldValueControl(input.control, () => ({
		// The user can't fill in a read-only field.
		required: required && !rest.readonly,
	}));

	// 4. Own wiring
	const typing: Props = { "ios-auto-correct": false, "ios-spell-check": false };
	const attachments = attachmentProps(() => {
		untrack(input.attached);
		const releases = [
			form.events.on("submit", passwordField.formSubmit),
			form.events.on("reset", passwordField.formReset),
		];
		return () => releases.forEach((release) => release());
	});
</script>

<Part
	tag="input"
	bind:ref
	state={input.state}
	attrs={passwordFieldStateMapping}
	{...typing}
	{...textControl.props}
	{...attachments}
	user={rest}
	after={{ type: input.type }}
/>
