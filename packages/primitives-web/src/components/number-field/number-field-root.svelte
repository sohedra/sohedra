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
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler, FormEventHandler, HTMLInputAttributes } from "svelte/elements";

	import {
		attachFieldInput,
		attachUserChanges,
		FieldRootContext,
		fieldValidationProps,
		isUserChangeEvent,
		LabelableContext,
		NULL_FIELD,
		NULL_LABELABLE,
		onFormReset,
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
			field: FieldRootContext.getOr(NULL_FIELD),
			labelable: LabelableContext.getOr(NULL_LABELABLE),
			defaultId: sohedraId(uid),
			platform: webPlatform,
		},
	);
	numberField.connect();
	NumberFieldRootContext.set(numberField);

	// 3. Shared behaviours
	const validation = fieldValidationProps(numberField.field, numberField.labelable, numberField);
	const attachToField = attachFieldInput(numberField.field, numberField.link);

	// 4. Own wiring
	// The hidden number input holds the value for forms and native validation (step, range,
	// required), announces the user's steps, takes a value set from outside (autofill, a script),
	// and passes its focus to the visible input.
	const onfocus: FocusEventHandler<HTMLInputElement> = () => {
		focusInputAtEnd(untrack(() => numberField.input) as HTMLElement | null);
	};

	// A value set from outside comes as `input` or `change`; a step the input announces is none.
	const onValueSet: FormEventHandler<HTMLInputElement> = (event) => {
		if (isUserChangeEvent(event)) {
			return;
		}
		const input = event.currentTarget;
		numberField.textEntry.autofill(input.valueAsNumber, event, {
			prevented: event.defaultPrevented,
		});
		// Flushed so the input's value can be compared with the store's now: an ignored or canceled
		// value is set back.
		flushSync();
		const text = serialize(untrack(() => numberField.value));
		if (input.value !== text) {
			input.value = text;
		}
	};

	/** Keeps the hidden input's value and default in step with the store, and follows form resets. */
	const attachValue: Attachment<HTMLInputElement> = (input) => {
		// Native validity sees a value the app set before the field's change watcher reads it.
		$effect.pre(() => {
			const text = serialize(numberField.value);
			if (input.value !== text) {
				input.value = text;
			}
			// The default follows the value, so the browser's own reset keeps it until the store
			// restores `defaultValue`.
			if (input.defaultValue !== text) {
				input.defaultValue = text;
			}
		});
		return onFormReset(input, numberField.reset);
	};

	const attachments = attachmentProps<HTMLInputElement>(
		attachRef<HTMLInputElement>(
			(element) => (inputRef = element),
			() => inputRef,
		),
		attachValue,
		attachUserChanges(() => numberField.userChanges),
		attachToField,
	);

	const hidden: HTMLInputAttributes = $derived({
		...validation({}),
		onfocus,
		oninput: onValueSet,
		onchange: onValueSet,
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
