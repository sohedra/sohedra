<!--
  @component
  The text field of the number field. Renders an `<input>` element.
-->
<script lang="ts">
	import type { InputRenderable, KeyEvent, MouseEvent, PasteEvent } from "@opentui/core";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { flushSync } from "svelte";

	import { attachFocusTarget, FormContext, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		keyFactsOf,
		modifiersOf,
		Part,
		type Props,
		usePlatform,
	} from "../../foundation/kernel/index.js";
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
	const platform = usePlatform();
	const attachInput = useFieldInput(numberField, {
		// The user can't change a read-only field.
		missing: () => numberField.required && !numberField.readOnly && numberField.value === null,
		mismatch: () => (numberField.readOnly ? undefined : numberField.mismatch),
		focus: platform.focus.focus,
	});

	// 4. Own wiring
	let input: InputRenderable | null = null;
	/** The text and its selection, for the key and paste rules. */
	function readTarget() {
		const text = numberField.inputValue;
		const caret = input?.cursorOffset ?? text.length;
		const { start, end } = input?.getSelection() ?? { start: caret, end: caret };
		return { text, selectionStart: start, selectionEnd: end };
	}

	function onInput(text: string) {
		// OpenTUI hands over the text without its key.
		entry.change(text, platform.events.none(), NOT_PREVENTED);
		if (input && input.value !== numberField.inputValue) input.value = numberField.inputValue;
	}
	function onKeyDown(key: KeyEvent) {
		if (entry.keyDown(keyFactsOf(key), readTarget(), key)) key.preventDefault();
	}
	function onPaste(event: PasteEvent) {
		const pasted = new TextDecoder().decode(event.bytes);
		const prevent = () => event.preventDefault();
		const none = platform.events.none();
		const caret = entry.clipboardPaste(pasted, readTarget(), none, NOT_PREVENTED, prevent);
		if (caret === null || input === null) return;
		// Writing the text puts the caret at its end: it goes back after what was pasted.
		flushSync();
		input.cursorOffset = caret;
	}
	function onMouseScroll(event: MouseEvent) {
		if (!event.scroll) return;
		const delta = event.scroll.direction === "down" ? 1 : -1;
		if (entry.wheel(0, delta, modifiersOf(event), event)) event.preventDefault();
	}

	const attachments = attachmentProps(
		(element: OpenTUIElement) => {
			// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
			input = element.renderable as InputRenderable;
			return () => (input = null);
		},
		attachInput,
		attachFocusTarget(numberField.link),
		numberField.attachInput,
	);
	const own = $derived<Props>({
		value: numberField.inputValue,
		focusable: !numberField.disabled,
		onInput,
		onKeyDown,
		onPaste,
		onMouseScroll,
		onFocus: () => numberField.inputFocusIn(NOT_PREVENTED),
		onBlur: () => numberField.inputFocusOut(platform.events.none(), NOT_PREVENTED),
		onSubmit: () => form.requestSubmit(platform.events.none()),
		...attachments,
	});
</script>

<Part tag="input" bind:ref state={numberField.state} {...own} user={rest} />
