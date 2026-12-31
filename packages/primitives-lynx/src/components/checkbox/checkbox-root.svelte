<!--
  @component
  Represents the checkbox itself. Renders a `<view>` element.
-->
<script lang="ts">
	import { CheckboxStore } from "@sohedra/primitives-core/checkbox";
	import { bound, makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import {
		FieldItemContext,
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import { isPhone, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { CheckboxGroupContext } from "../checkbox-group/checkbox-group-context.js";
	import { checkboxStateMapping, PARENT_CHECKBOX_CLASS } from "./checkbox-attributes.js";
	import { CheckboxRootContext } from "./checkbox-context.js";
	import type { CheckboxRootProps } from "./checkbox-types.js";

	// 1. Props
	let {
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled,
		readOnly,
		required,
		indeterminate,
		name,
		value,
		parent,
		ref = $bindable(null),
		...rest
	}: CheckboxRootProps = $props();

	// 2. Store and context
	const form = FormContext.current();
	const checkbox = new CheckboxStore<LynxTypes>(
		() => ({
			defaultChecked,
			onCheckedChange,
			disabled,
			readOnly,
			required,
			indeterminate,
			name: name ?? undefined,
			value,
			parent,
			uncheckedValue: undefined,
		}),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			field: FieldRootContext.current(),
			fieldset: FieldsetRootContext.current(),
			fieldItem: FieldItemContext.current(),
			group: CheckboxGroupContext.getOr(null),
			labelable: LabelableContext.current(),
		},
	);
	checkbox.connect();
	CheckboxRootContext.set(checkbox);

	// 3. Shared behaviours
	const control = useCheckedControl(checkbox, () => ({
		isMixed: checkbox.indeterminate,
		ownsLabel: checkbox.ownsControlId,
	}));

	// 4. Own wiring
	// Enter submits the form and Space ticks, as on the web.
	function onkeydown(event: LynxKeyEvent) {
		if (readPressKey(event) !== "enter") return;
		makeEventPreventable(event).preventSohedraHandler();
		// A held key submits once.
		if (!checkbox.disabled && !event.repeat) {
			form.submitOnKey(event);
		}
	}
</script>

<Part
	bind:ref
	state={checkbox.state}
	attrs={checkboxStateMapping(checkbox.state)}
	class={checkbox.isParent ? PARENT_CHECKBOX_CLASS : undefined}
	accessibility-role-description="checkbox"
	onkeydown={isPhone() ? undefined : onkeydown}
	{...control.props}
	user={rest}
	after={control.after}
/>
