<!--
  @component
  Represents the checkbox itself. Renders a `<span>` element and a hidden `<input>` beside it.
-->
<script lang="ts">
	import { CheckboxStore } from "@sohedra/primitives-core/checkbox";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { KeyboardEventHandler } from "svelte/elements";

	import {
		FieldItemContext,
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		NULL_FIELD,
		NULL_FIELD_ITEM,
		NULL_FIELDSET,
		NULL_LABELABLE,
		useCheckedControl,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		makeEventPreventable,
		Part,
		type Props,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { CheckboxGroupContext } from "../checkbox-group/checkbox-group-context.js";
	import { checkboxStateMapping, PARENT_CHECKBOX_ATTRIBUTE } from "./checkbox-attributes.js";
	import { CheckboxRootContext } from "./checkbox-context.js";
	import { submitFormOnEnter } from "./checkbox-root-submit.js";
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
		form,
		value,
		uncheckedValue,
		parent,
		id,
		nativeButton = false,
		"aria-labelledby": ariaLabelledBy,
		inputRef = $bindable(null),
		ref = $bindable(null),
		...rest
	}: CheckboxRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const checkbox = new CheckboxStore<WebTypes>(
		() => ({
			defaultChecked,
			onCheckedChange,
			disabled,
			readOnly,
			required,
			indeterminate,
			name,
			value,
			parent,
			uncheckedValue,
			id,
			nativeButton,
			labelledBy: ariaLabelledBy,
			label: rest["aria-label"],
		}),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			field: FieldRootContext.getOr(NULL_FIELD),
			fieldset: FieldsetRootContext.getOr(NULL_FIELDSET),
			fieldItem: FieldItemContext.getOr(NULL_FIELD_ITEM),
			group: CheckboxGroupContext.getOr(null),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			inputId: sohedraId(uid, "input"),
		},
	);
	checkbox.connect();
	CheckboxRootContext.set(checkbox);

	// 3. Shared behaviours
	const input = bound(
		() => inputRef,
		(element) => (inputRef = element),
	);
	const control = useCheckedControl(checkbox, () => ({
		type: "checkbox",
		rootId: sohedraId(uid),
		native: nativeButton,
		form,
		name: checkbox.inputName,
		value: checkbox.inputValue,
		uncheckedValue,
		inputRef: input,
	}));

	// 4. Own wiring
	// Keeps the button wiring from treating Enter as a press: Enter submits the form instead.
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key !== "Enter") {
			return;
		}
		makeEventPreventable(event).preventSohedraHandler();
		if (!event.defaultPrevented) {
			submitFormOnEnter(event, control.input?.form ?? null);
		}
	};

	// The parent checkbox's `aria-controls` names the id each child's element renders with (a
	// `render` snippet may give its own), registered again when the part's id changes.
	const attachChildId: Attachment<HTMLElement> = (element) => {
		// Reports the rendered id to the parent checkbox.
		$effect(() => {
			// The element's id isn't reactive: a new part id renders there, and is reported again;
			// so is the child's value, or its becoming the parent.
			void [control.id, checkbox.value, checkbox.isParent];
			return untrack(() => checkbox.registerChildId(element.id));
		});
	};

	// A native click on the input clears `indeterminate`, so it is written again whenever
	// `checked` changes.
	const attachIndeterminate: Attachment<HTMLInputElement> = (element) => {
		// Keeps the input's `indeterminate` property in step with the store.
		$effect(() => {
			// A native click clears `indeterminate` and changes `checked`, which writes it back.
			void checkbox.checked;
			element.indeterminate = checkbox.indeterminate;
		});
	};

	const own = { onkeydown, ...attachmentProps(attachChildId) };

	// After the user's props: a parent checkbox controls its children.
	const parentProps = (merged: Props): Props =>
		checkbox.isParent ? { ...merged, "aria-controls": checkbox.ariaControls } : merged;
</script>

<!-- No whitespace between the elements: it would render text beside the checkbox. -->
<Part
	tag="span"
	bind:ref
	state={checkbox.state}
	attrs={checkboxStateMapping(checkbox.state)}
	id={control.id}
	role="checkbox"
	aria-checked={checkbox.indeterminate ? "mixed" : checkbox.state.checked}
	aria-readonly={checkbox.readOnly || undefined}
	aria-required={checkbox.required || undefined}
	{...control.props}
	{...{ [PARENT_CHECKBOX_ATTRIBUTE]: checkbox.isParent ? "" : undefined }}
	{...own}
	user={rest}
	after={[parentProps, control.after]}
/>{#if checkbox.submitsUncheckedValue}<input {...control.unchecked} />{/if}<input
	{...control.hidden}
	{@attach attachIndeterminate}
/>
