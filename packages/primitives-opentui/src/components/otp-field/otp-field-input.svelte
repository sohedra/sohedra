<!--
  @component
  Shows one character of the code. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, PasteEvent, Renderable } from "@opentui/core";
	import { watch } from "@sohedra/primitives-core/foundation/kernel";
	import { OTPFieldInputStore } from "@sohedra/primitives-core/otp-field";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { FormContext } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		keyFactsOf,
		noteTextBox,
		Part,
		skipInTabOrder,
		typedCharacter,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { OTPFieldRootContext } from "./otp-field-context.js";
	import type { OTPFieldInputProps, OTPFieldInputState } from "./otp-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: OTPFieldInputProps = $props();

	// 2. Store and context
	const form = FormContext.current();
	const otpField = OTPFieldRootContext.get("OTPField.Input");
	const slot = new OTPFieldInputStore<OpenTUITypes>({ otpField });

	// 4. Own wiring
	const index = $derived(slot.index);
	const state = $derived(otpField.activeSlotState(index));
	const attachItem = attachCollectionItem(slot.entry, () => ({
		disabled: otpField.disabled,
		label: undefined,
	}));
	const { textEntry } = otpField;
	const NOT_PREVENTED = { prevented: false };

	function onKeyDown(key: KeyEvent) {
		if (readPressKey(key) === "enter") {
			form.requestSubmit(key);
			return;
		}
		if (textEntry.keyDown(index, { ...keyFactsOf(key), fullSelection: true }, key)) {
			key.preventDefault();
			key.stopPropagation();
			return;
		}
		const character = typedCharacter(key);
		if (character === null) return;
		key.preventDefault();
		textEntry.input(index, character, key, NOT_PREVENTED);
	}
	function onPaste(event: PasteEvent) {
		const text = new TextDecoder().decode(event.bytes);
		textEntry.clipboardPaste(index, text, undefined, NOT_PREVENTED, () => event.preventDefault());
	}
	// A press past the end of the code goes to its end, so OpenTUI doesn't focus this slot itself.
	function onMouseDown(event: MouseEvent) {
		if (event.button === 0 && otpField.slotPress(index, NOT_PREVENTED)) event.preventDefault();
	}

	const attachments = attachmentProps(attachItem, (element: OpenTUIElement) => {
		noteTextBox(element);
		// The field's focused state goes with a disabled slot's.
		watch(
			() => otpField.disabled,
			() => () => otpField.setSlotFocused(slot, false),
		);
		// Boundary: an attached box has its renderable. The slots are one stop for Tab.
		return skipInTabOrder(element.renderable as Renderable, () => otpField.activeIndex !== index);
	});
</script>

{#snippet character({ state: { value } }: { state: OTPFieldInputState })}
	<text>{value !== "" && otpField.mask ? "•" : value}</text>
{/snippet}

<Part
	bind:ref
	{state}
	focusable={!otpField.disabled}
	{onKeyDown}
	{onPaste}
	{onMouseDown}
	onFocus={() => otpField.slotFocusIn(slot, index, NOT_PREVENTED)}
	onBlur={() => otpField.slotFocusOut(NOT_PREVENTED)}
	{...attachments}
	user={rest}
	body={rest.children ? undefined : character}
/>
