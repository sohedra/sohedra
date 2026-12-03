<!--
  @component
  Groups all OTP field parts and manages their state. Renders a `<div>` element and a hidden
  `<input>` beside it.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { OTPFieldStore } from "@sohedra/primitives-core/otp-field";
	import { BROWSER } from "esm-env";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type { FocusEventHandler, FormEventHandler, HTMLInputAttributes } from "svelte/elements";

	import { observeOrder } from "../../foundation/collection/index.js";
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
		Part,
		useDirection,
		visuallyHiddenInputProps,
		webPlatform,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { otpFieldRootStateMapping } from "./otp-field-attributes.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldRootProps } from "./otp-field-types.js";

	// 1. Props
	let {
		"aria-describedby": ariaDescribedBy,
		"aria-labelledby": ariaLabelledBy,
		id,
		autoComplete,
		defaultValue,
		value = $bindable(),
		onValueChange,
		onValueComplete,
		onValueInvalid,
		form,
		length,
		autoSubmit,
		mask,
		inputMode,
		validationType,
		normalizeValue,
		disabled,
		readOnly,
		required,
		name,
		ref = $bindable(null),
		...rest
	}: OTPFieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = useDirection();
	const otpField = new OTPFieldStore<WebTypes>(
		() => ({
			id,
			defaultValue,
			onValueChange,
			onValueInvalid,
			onValueComplete,
			length,
			autoSubmit,
			mask,
			autoComplete: autoComplete ?? undefined,
			inputMode: inputMode ?? undefined,
			validationType,
			normalizeValue,
			disabled,
			readOnly,
			required,
			name,
			form,
			ariaLabelledBy: ariaLabelledBy ?? undefined,
			direction: direction.current,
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
	otpField.connect();
	otpField.slots.connectOrder(observeOrder);
	OTPFieldRootContext.set(otpField);

	// 3. Shared behaviours
	const validation = fieldValidationProps(otpField.field, otpField.labelable, otpField);
	const attachToField = attachFieldInput(otpField.field, otpField.link);

	// 4. Own wiring
	// The hidden text input holds the value for forms and native validation, announces the user's
	// entries and takes autofill. The browser focuses it when it reports it invalid: the first slot
	// takes focus instead.
	const onfocus: FocusEventHandler<HTMLInputElement> = () => {
		otpField.focusSlot(0);
	};

	// An entry the input announces is no autofill.
	const onAutofill: FormEventHandler<HTMLInputElement> = (event) => {
		if (isUserChangeEvent(event)) {
			return;
		}
		const input = event.currentTarget;
		otpField.textEntry.autofill(input.value, event, { prevented: event.defaultPrevented });
		// An ignored, rejected or canceled autofill is set back.
		const current = untrack(() => otpField.value);
		if (input.value !== current) {
			input.value = current;
		}
	};

	/** Keeps the hidden input's value and default in step with the store, and follows form resets. */
	const attachValue: Attachment<HTMLInputElement> = (input) => {
		// Native validity sees a value the app set before the field's change watcher reads it.
		$effect.pre(() => {
			const current = otpField.value;
			if (input.value !== current) {
				input.value = current;
			}
			// The default follows the value, so the browser's own reset keeps it until the store
			// restores `defaultValue`.
			if (input.defaultValue !== current) {
				input.defaultValue = current;
			}
		});
		return onFormReset(input, otpField.reset);
	};

	const rootAttachments = attachmentProps(otpField.attachRoot);
	const hiddenAttachments = attachmentProps<HTMLInputElement>(
		otpField.attachHiddenInput,
		attachValue,
		attachUserChanges(() => otpField.userChanges),
		attachToField,
	);

	const hidden: HTMLInputAttributes = $derived({
		...validation({}),
		onfocus,
		oninput: onAutofill,
		type: "text",
		// Only without a name, which identifies the input otherwise.
		id: otpField.name == null ? `${otpField.controlId.value}-hidden-input` : undefined,
		form: otpField.form,
		name: otpField.name,
		// The server renders the value; in the browser the attachment owns it.
		...(BROWSER ? undefined : { value: otpField.value }),
		autocomplete: otpField.autoComplete as HTMLInputAttributes["autocomplete"],
		inputmode: otpField.inputMode as HTMLInputAttributes["inputmode"],
		minlength: otpField.length,
		maxlength: otpField.length,
		pattern: otpField.pattern,
		disabled: otpField.disabled,
		readonly: otpField.readOnly,
		required: otpField.required,
		"aria-hidden": "true",
		tabindex: -1,
		...visuallyHiddenInputProps(Boolean(otpField.name)),
		...hiddenAttachments,
	});
</script>

<Part
	tag="div"
	bind:ref
	state={otpField.state}
	attrs={otpFieldRootStateMapping}
	role="group"
	aria-describedby={otpField.labelable.describedBy(ariaDescribedBy ?? undefined)}
	aria-labelledby={otpField.labels.value}
	{...rootAttachments}
	user={rest}
/>{#if otpField.hasValidLength}<input {...hidden} />{/if}
