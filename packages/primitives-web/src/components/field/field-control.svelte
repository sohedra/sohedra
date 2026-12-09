<!--
  @component
  The form control to label and validate. Renders an `<input>` element.

  You can omit this part and use any Sohedra input component instead (Switch works with Field out
  of the box).
-->
<script lang="ts">
	import { FieldControlStore } from "@sohedra/primitives-core/field";
	import { bound, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { BROWSER } from "esm-env";
	import { flushSync } from "svelte";
	import type { FormEventHandler } from "svelte/elements";

	import {
		FieldControlOwnerContext,
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import { createChangeEventDetails, Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldControlProps } from "./field-types.js";

	// 1. Props
	let {
		id,
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		ref = $bindable(null),
		...rest
	}: FieldControlProps = $props();

	const uid = $props.id();

	// 2. Store and context
	// As the element of another text control (PasswordField.Input's `render`), the props given
	// carry that control's field wiring: this one passes them through and registers nothing.
	const owner = FieldControlOwnerContext.current();
	const control = owner
		? null
		: new FieldControlStore<WebTypes>(
				() => ({
					defaultValue,
					onValueChange,
					disabled: disabled ?? undefined,
					name: name ?? undefined,
					id: id ?? undefined,
					// An input event whose text is the current value is no change (no `onValueChange`).
					echoesWrites: true,
				}),
				{
					value: bound(
						() => value,
						(next) => (value = next),
					),
					field: FieldRootContext.current(),
					fieldset: FieldsetRootContext.current(),
					labelable: LabelableContext.current(),
					defaultId: sohedraId(uid),
					flush: flushSync,
				},
			);
	control?.connect();

	// 3. Shared behaviours
	const fieldControl = control && useFieldValueControl(control);

	// 4. Own wiring
	// Owned, the input reports each edit to its own callback only; the owner's handlers change the
	// value. Placed in `after`, so it reads the typed text before the owner may revert it.
	const reportInput: FormEventHandler<HTMLInputElement> = (event) => {
		onValueChange?.(event.currentTarget.value, createChangeEventDetails(REASONS.none, event));
	};
</script>

{#if control && fieldControl}
	<Part
		tag="input"
		bind:ref
		state={control.state}
		attrs={fieldStateMapping}
		id={fieldControl.id}
		{...fieldControl.props}
		user={rest}
		after={fieldControl.after}
	/>
{:else if owner}
	<Part
		tag="input"
		bind:ref
		state={owner.state}
		attrs={fieldStateMapping}
		{id}
		{name}
		{disabled}
		{...BROWSER ? {} : { value }}
		user={rest}
		after={{ oninput: reportInput }}
	/>
{/if}
