<!--
  @component
  The form control to label and validate. Renders an `<input>` element.

  You can omit this part and use any Sohedra input component instead (Switch works with Field out
  of the box).
-->
<script lang="ts">
	import { FieldControlStore } from "@sohedra/primitives-core/field";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { fieldStateMapping } from "./field-attributes.js";
	import type { FieldControlProps } from "./field-types.js";

	// 1. Props
	let {
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		required = false,
		ref = $bindable(null),
		...rest
	}: FieldControlProps = $props();

	// 2. Store and context
	const control = new FieldControlStore<LynxTypes>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			name: name ?? undefined,
			// Lynx tells of a text that `setValue` wrote too.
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
		},
	);
	control.connect();

	// 3. Shared behaviours
	const fieldControl = useFieldValueControl(control, () => ({
		// The user can't fill in a read-only field.
		required: required && !rest.readonly,
	}));
</script>

<Part
	tag="input"
	bind:ref
	state={control.state}
	attrs={fieldStateMapping}
	{...fieldControl.props}
	user={rest}
/>
