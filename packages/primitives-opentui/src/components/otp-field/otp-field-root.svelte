<!--
  @component
  Groups all OTP field parts and manages their state. Renders a `<box>` element.
-->
<script lang="ts">
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { OTPFieldStore } from "@sohedra/primitives-core/otp-field";

	import {
		FieldRootContext,
		FieldsetRootContext,
		FormContext,
		LabelableContext,
		useFieldInput,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		DirectionContext,
		Part,
		usePlatform,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldRootProps } from "./otp-field-types.js";

	// 1. Props
	let {
		defaultValue,
		value = $bindable(),
		onValueChange,
		onValueComplete,
		onValueInvalid,
		length,
		autoSubmit,
		mask,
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
	const direction = DirectionContext.current();
	const form = FormContext.current();
	const platform = usePlatform();
	const otpField = new OTPFieldStore<OpenTUITypes>(
		() => ({
			id: undefined,
			defaultValue,
			onValueChange,
			onValueInvalid,
			onValueComplete,
			length,
			autoSubmit,
			mask,
			autoComplete: undefined,
			inputMode: undefined,
			validationType,
			normalizeValue,
			disabled,
			readOnly,
			required,
			name,
			form: undefined,
			ariaLabelledBy: undefined,
			rtl: direction.direction === "rtl",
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
			platform: {
				...platform,
				form: { requestSubmit: () => form.requestSubmit(platform.events.none()) },
			},
		},
	);
	otpField.connect();
	OTPFieldRootContext.set(otpField);

	// 3. Shared behaviours
	const attachInput = useFieldInput(otpField, {
		// The user can't fill in a read-only field.
		missing: () => otpField.required && !otpField.readOnly && !otpField.filled,
		mismatch: () =>
			otpField.filled && !otpField.readOnly && !otpField.state.complete
				? "patternMismatch"
				: undefined,
		focus: () => otpField.focusSlot(otpField.activeIndex),
	});

	const attachments = attachmentProps(otpField.attachRoot, attachInput);
</script>

<Part bind:ref state={otpField.state} {...attachments} user={rest} />
