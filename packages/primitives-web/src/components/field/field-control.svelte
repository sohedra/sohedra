<!--
  @component
  The form control to label and validate. Renders an `<input>` element.

  You can omit this part and use any Sohedra input component instead (Switch works with Field out
  of the box).
-->
<script lang="ts">
	import { FieldControlStore } from "@sohedra/primitives-core/field";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { BROWSER } from "esm-env";
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler, FormEventHandler, KeyboardEventHandler } from "svelte/elements";

	import {
		FieldRootContext,
		LabelableContext,
		NULL_FIELD,
		NULL_LABELABLE,
		useFieldValueControl,
	} from "../../foundation/form/index.js";
	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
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
	const control = new FieldControlStore<WebTypes>(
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
			field: FieldRootContext.getOr(NULL_FIELD),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			defaultId: sohedraId(uid),
			flush: flushSync,
		},
	);
	control.connect();

	// 3. Shared behaviours
	const fieldControl = useFieldValueControl(control);

	// 4. Own wiring
	// A canceled or declined change shows the store's value again.
	const oninput: FormEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		if (!control.input(input.value, event, { prevented: event.defaultPrevented })) {
			input.value = untrack(() => control.serialized);
		}
	};
	const onfocus: FocusEventHandler<HTMLInputElement> = () => control.focusIn();
	const onblur: FocusEventHandler<HTMLInputElement> = (event) =>
		control.focusOut(event.currentTarget.value);
	// Enter in a text input: a `render` snippet's `<textarea>` keeps it for a new line.
	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		if (input.tagName !== "INPUT" || event.key !== "Enter") {
			return;
		}
		control.enter(() => input.value, { prevented: event.defaultPrevented, form: input.form });
	};

	/** Keeps the element's value and default value in step with the store. */
	const attachValue: Attachment<HTMLElement> = (element) => {
		const input = element as HTMLInputElement;
		// Text typed before hydration differs from the server-rendered default: keep it, as a native
		// `bind:value` does.
		if ("defaultValue" in input && input.value !== input.defaultValue) {
			control.adopt(input.value);
		}
		// The element holds a value set from outside before the field's change watcher reads native
		// validity, or validation would see the old value.
		$effect.pre(() => {
			const text = control.serialized;
			const defaultText = control.defaultSerialized;
			if (!("defaultValue" in input)) {
				return;
			}
			// Set before `value`: on an input the user hasn't edited, setting `defaultValue` also sets
			// `value`. Unchanged values aren't rewritten, which keeps the caret and `minlength` working.
			if (input.defaultValue !== defaultText) {
				input.defaultValue = defaultText;
			}
			if (input.value !== text) {
				input.value = text;
			}
		});
	};

	// The server renders the value; in the browser `attachValue` owns it, so hydration never
	// overwrites text typed before it.
	const serverValue = $derived(BROWSER ? undefined : { value: control.serialized });
</script>

<Part
	tag="input"
	bind:ref
	state={control.state}
	attrs={fieldStateMapping}
	id={fieldControl.id}
	disabled={control.disabled}
	name={control.name}
	{...fieldControl.props}
	{...serverValue}
	{oninput}
	{onfocus}
	{onblur}
	{onkeydown}
	{@attach attachValue}
	user={rest}
	after={fieldControl.after}
/>
