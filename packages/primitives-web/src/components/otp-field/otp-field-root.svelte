<!--
  @component
  Groups all OTP field parts and manages their state. Renders a `<div>` element and a hidden
  `<input>` beside it.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { OTPFieldStore } from "@sohedra/primitives-core/otp-field";
	import { BROWSER } from "esm-env";
	import type { FocusEventHandler, HTMLInputAttributes } from "svelte/elements";

	import {
		FieldRootContext,
		FieldsetRootContext,
		LabelableContext,
		useFieldNativeInput,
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
			rtl: direction.current === "rtl",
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
	otpField.connect();
	OTPFieldRootContext.set(otpField);

	// 3. Shared behaviours
	// The hidden text input holds the value for forms and native validation, announces the user's
	// entries and takes autofill.
	const native = useFieldNativeInput(otpField, {
		value: () => otpField.value,
		changes: otpField.userChanges,
		set: (input, event) => {
			otpField.textEntry.autofill(input.value, event, { prevented: event.defaultPrevented });
		},
	});

	// 4. Own wiring
	// The browser focuses the hidden input when it reports it invalid: the first slot takes focus
	// instead.
	const onfocus: FocusEventHandler<HTMLInputElement> = () => {
		otpField.focusSlot(0);
	};

	const rootAttachments = attachmentProps(otpField.attachRoot);
	const hiddenAttachments = {
		...attachmentProps<HTMLInputElement>(otpField.attachHiddenInput),
		...native.attachments,
	};

	const hidden: HTMLInputAttributes = $derived({
		...native.after({}),
		onfocus,
		oninput: native.onValueSet,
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
