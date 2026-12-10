<!--
  @component
  Groups all parts of the number field and manages its state. Renders a `<div>` element and a
  hidden `<input>` beside it.
-->
<script module lang="ts">
	/** The hidden input's value: the number, or empty. */
	function serialize(value: number | null): string {
		return value === null ? "" : String(value);
	}
</script>

<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { NumberFieldStore } from "@sohedra/primitives-core/number-field";
	import { BROWSER } from "esm-env";
	import { flushSync } from "svelte";
	import type { FocusEventHandler, HTMLInputAttributes } from "svelte/elements";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useFieldNativeInput,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		Part,
		visuallyHiddenInputProps,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import { focusInputAtEnd } from "./number-field-input-focus.js";
	import type { NumberFieldRootProps } from "./number-field-types.js";

	// 1. Props
	let {
		id,
		min,
		max,
		smallStep,
		step,
		largeStep,
		required,
		disabled,
		readOnly,
		form,
		name,
		value = $bindable(),
		defaultValue,
		onValueChange,
		onValueCommitted,
		allowWheelScrub,
		snapOnStep,
		allowOutOfRange,
		format,
		locale,
		inputRef = $bindable(null),
		ref = $bindable(null),
		...rest
	}: NumberFieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const numberField = new NumberFieldStore<WebTypes>(
		() => ({
			id,
			defaultValue,
			onValueChange,
			onValueCommitted,
			min,
			max,
			step,
			smallStep,
			largeStep,
			required,
			disabled,
			readOnly,
			name,
			form,
			allowWheelScrub,
			snapOnStep,
			allowOutOfRange,
			format,
			locale,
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
			platform: webPlatform,
		},
	);
	numberField.connect();
	NumberFieldRootContext.set(numberField);

	// 3. Shared behaviours
	// The hidden number input holds the value for forms and native validation (step, range,
	// required), announces the user's steps and takes a value set from outside (autofill, a script).
	const native = useFieldNativeInput(numberField, {
		value: () => serialize(numberField.value),
		changes: numberField.userChanges,
		set: (input, event) => {
			numberField.textEntry.autofill(input.valueAsNumber, event, {
				prevented: event.defaultPrevented,
			});
			// Flushed so the input's value can be compared with the store's now: an ignored or
			// canceled value is set back.
			flushSync();
		},
	});

	// 4. Own wiring
	// The hidden input passes its focus to the visible input.
	const onfocus: FocusEventHandler<HTMLInputElement> = () => {
		focusInputAtEnd(numberField.input as HTMLElement | null);
	};

	const attachments = {
		...attachmentProps<HTMLInputElement>(
			attachRef<HTMLInputElement>(
				(element) => (inputRef = element),
				() => inputRef,
			),
		),
		...native.attachments,
	};

	const hidden: HTMLInputAttributes = $derived({
		...native.after({}),
		onfocus,
		oninput: native.onValueSet,
		onchange: native.onValueSet,
		type: "number",
		form: numberField.form,
		name: numberField.name,
		// The server renders the value; in the browser the attachment owns it.
		...(BROWSER ? undefined : { value: serialize(numberField.value) }),
		min: numberField.min,
		max: numberField.max,
		// Step validation needs an explicit `min` to start the grid from.
		step,
		disabled: numberField.disabled,
		readonly: numberField.readOnly,
		required: numberField.required,
		"aria-hidden": "true",
		tabindex: -1,
		...visuallyHiddenInputProps(Boolean(numberField.name)),
		...attachments,
	});
</script>

<Part
	tag="div"
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	user={rest}
/><input {...hidden} />
