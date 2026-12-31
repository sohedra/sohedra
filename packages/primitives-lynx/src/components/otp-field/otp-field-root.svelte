<!--
  @component
  Groups all OTP field parts and manages their state. Renders a `<view>` element with an `<input>` in
  it, which takes the text.
-->
<script lang="ts">
	import { bound, REASONS, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { OTPFieldStore } from "@sohedra/primitives-core/otp-field";
	import type { LynxElement, LynxElements } from "@sohedra/svelte-lynx";

	import { takeFieldKey } from "../../foundation/filter/index.js";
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
		isPhone,
		lynxPlatform,
		Part,
		useFocusRecord,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { otpFieldRootStateMapping } from "./otp-field-attributes.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldRootProps, OTPFieldRootState } from "./otp-field-types.js";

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
		"accessibility-label": label,
		ref = $bindable(null),
		...rest
	}: OTPFieldRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const direction = DirectionContext.current();
	const form = FormContext.current();
	let input: LynxElement | null = null;
	const otpField = new OTPFieldStore<LynxTypes>(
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
				...lynxPlatform,
				form: { requestSubmit: () => form.requestSubmit(lynxPlatform.events.none()) },
			},
			fieldElement: () => input,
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

	// 4. Own wiring
	const record = useFocusRecord();
	/** The slot the text field's caret is at: after its text, or the last one. */
	const caretSlot = () => Math.min(otpField.value.length, otpField.length - 1);
	// The slot that takes the next character follows the text.
	watch(
		() => otpField.value,
		() => {
			if (otpField.focused) {
				otpField.slotFocused(caretSlot());
			}
		},
		{ lazy: true },
	);

	/** Shows the value again, with the caret after it. */
	function showValue(field: LynxElement) {
		void field.invoke("setValue", { value: otpField.value });
	}
	const oninput: LynxElements["input"]["oninput"] = (event) => {
		const { value, inputType } = event.detail;
		const reason = inputType === "paste" ? REASONS.inputPaste : REASONS.inputChange;
		if (!otpField.textEntry.fieldInput(value, event, reason)) {
			showValue(event.currentTarget);
		}
	};
	// A tap would put the caret between two characters that nobody sees.
	const onselection: LynxElements["input"]["onselection"] = ({ currentTarget, detail }) => {
		const end = otpField.value.length;
		// One past the end belongs to a character that Lynx tells of next.
		if (detail.selectionStart >= end) return;
		void currentTarget.invoke("setSelectionRange", { selectionStart: end, selectionEnd: end });
	};
	const onfocus: LynxElements["input"]["onfocus"] = (event) => {
		record.props.onfocus(event);
		otpField.slotFocusIn(otpField, caretSlot(), { prevented: false });
	};
	const onblur = () => {
		record.props.onblur();
		// A phone also takes the focus from a text field that was disabled, which touches no field.
		if (!otpField.disabled) {
			otpField.slotFocusOut({ prevented: false });
		}
	};
	const attachField = (element: LynxElement) => {
		input = element;
		const release = attachInput(element);
		// The field's focused state goes with a disabled text field's, or with one that goes.
		watch(
			() => otpField.disabled,
			() => () => otpField.setSlotFocused(otpField, false),
		);
		return () => {
			input = null;
			release();
		};
	};
	const attachment = attachmentProps(otpField.attachRoot);
</script>

<!-- The slots, and the text field over them: barely there, since a screen reader skips one at 0. -->
{#snippet body({ state }: { state: OTPFieldRootState })}
	{@render rest.children?.({ state })}
	<input
		value={otpField.value}
		type={otpField.validationType === "numeric" ? "number" : "text"}
		disabled={otpField.disabled}
		readonly={otpField.readOnly}
		confirm-type={form.isNull ? "done" : "go"}
		ignore-focus={false}
		ios-auto-correct={false}
		ios-spell-check={false}
		accessibility-label={label}
		style="position: absolute; top: 0; right: 0; bottom: 0; left: 0; opacity: 0.01"
		{oninput}
		{onselection}
		{onfocus}
		{onblur}
		onkeydown={isPhone() ? undefined : takeFieldKey}
		onconfirm={form.submitOnKey}
		{@attach attachField}
	/>
{/snippet}

<Part
	bind:ref
	state={otpField.state}
	attrs={otpFieldRootStateMapping}
	{...attachment}
	user={rest}
	{body}
/>
