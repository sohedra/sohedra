<!--
  @component
  The text field of the number field. Renders an `<input>` element.
-->
<script lang="ts">
	import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
	import { systemInfo, type LynxElements, type LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { attachFocusTarget, FormContext, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		isPhone,
		keyFactsOf,
		lynxPlatform,
		Part,
		type Props,
		takeKey,
		useFocusRecord,
	} from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldInputProps } from "./number-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NumberFieldInputProps = $props();

	// 2. Store and context
	const form = FormContext.current();
	const numberField = NumberFieldRootContext.get("NumberField.Input");
	const entry = numberField.textEntry;
	const NOT_PREVENTED = { prevented: false };

	// 3. Shared behaviours
	const attachInput = useFieldInput(numberField, {
		// The user can't change a read-only field.
		missing: () => numberField.required && !numberField.readOnly && numberField.value === null,
		mismatch: () => (numberField.readOnly ? undefined : numberField.mismatch),
		focus: lynxPlatform.focus.focus,
	});
	const record = useFocusRecord();

	// 4. Own wiring
	// A number pad takes only what it is for: digits, or digits and a point. Any other text needs the
	// whole keyboard.
	const type = $derived.by(() => {
		if (numberField.minWithDefault < 0) return "text";
		const formatter = lynxPlatform.locale.numberFormat(numberField.locale, numberField.format);
		const point = formatter.formatToParts(1.5).find((part) => part.type === "decimal")?.value;
		if (systemInfo.platform === "iOS") {
			// An iPhone also leaves the rest out of the text it shows ("50%", "1,234"), and its point is
			// that of the phone's region.
			const longest = formatter.format(Math.min(numberField.maxWithDefault, 1_000_000));
			return point === undefined && /^\d+$/.test(longest) ? "number" : "text";
		}
		if (point === undefined) return "number";
		return point === "." ? "digit" : "text";
	});

	const oninput: LynxElements["input"]["oninput"] = (event) => {
		const { value } = event.detail;
		entry.change(value, event, NOT_PREVENTED);
		if (numberField.inputValue !== value) {
			// The attribute still has the old text, so writing it again would reach nothing.
			void event.currentTarget.invoke("setValue", { value: numberField.inputValue });
		}
	};
	const onfocus: LynxElements["input"]["onfocus"] = (event) => {
		record.props.onfocus(event);
		numberField.inputFocusIn(NOT_PREVENTED);
	};
	const onblur: LynxElements["input"]["onblur"] = (event) => {
		record.props.onblur();
		numberField.inputFocusOut(event, NOT_PREVENTED);
	};
	/** The keys that step, on a desktop. Lynx can't keep the others out of the text. */
	function onkeydown(event: LynxKeyEvent) {
		const target = { text: numberField.inputValue, selectionStart: null, selectionEnd: null };
		const facts = keyFactsOf(event);
		// What is typed is the text's.
		if (entry.keyDown(facts, target, event) || isTypingKey(facts)) takeKey(event);
	}

	const attachments = attachmentProps(
		attachInput,
		attachFocusTarget(numberField.link),
		numberField.attachInput,
	);
	const own = $derived<Props>({
		value: numberField.inputValue,
		type,
		disabled: numberField.disabled,
		readonly: numberField.readOnly,
		"confirm-type": form.isNull ? "done" : "go",
		"accessibility-role-description": "Number field",
		oninput,
		onfocus,
		onblur,
		onkeydown: isPhone() ? undefined : onkeydown,
		onconfirm: form.requestSubmit,
		...attachments,
	});
</script>

<Part
	tag="input"
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	{...own}
	user={rest}
/>
