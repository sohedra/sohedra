<!--
  @component
  The text field of the number field. Renders an `<input>` element.
-->
<script lang="ts">
	import type {
		InputRenderable,
		KeyEvent,
		MouseEvent,
		PasteEvent,
		Renderable,
	} from "@opentui/core";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { flushSync } from "svelte";

	import { attachFocusTarget, FormContext, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		isMouseOver,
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
		// OpenTUI has no read-only field: this puts the text back. It hands it over without its key.
		if (numberField.interactive) entry.change(text, platform.events.none(), NOT_PREVENTED);
		if (input && input.value !== numberField.inputValue) input.value = numberField.inputValue;
	}
	function onBlur() {
		// OpenTUI also blurs a text field that is gone, which commits nothing.
		if (input) {
			numberField.inputFocusOut(platform.events.none(), NOT_PREVENTED);
		}
	}
	function onKeyDown(key: KeyEvent) {
		const source = { prevented: key.defaultPrevented };
		if (!entry.keyDown(keyFactsOf(key), readTarget(), key, source)) return;
		key.preventDefault();
		key.stopPropagation();
	}
	function onPaste(event: PasteEvent) {
		const pasted = new TextDecoder().decode(event.bytes);
		const caret = entry.clipboardPaste(
			pasted,
			readTarget(),
			platform.events.none(),
			{ prevented: event.defaultPrevented },
			() => event.preventDefault(),
		);
		if (caret === null || input === null) return;
		// Writing the text puts the caret at its end: it goes back after what was pasted.
		flushSync();
		input.cursorOffset = caret;
	}
	/** The way the wheel turns, across and down. */
	const TURNS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] } as const;
	function onMouseScroll(event: MouseEvent) {
		// OpenTUI hands the focused element a turn over nothing.
		if (!event.scroll || !isMouseOver(event)) return;
		const [across, down] = TURNS[event.scroll.direction];
		// What scrolls around the field would turn with it.
		if (entry.wheel(across, down, modifiersOf(event), event)) {
			event.stopPropagation();
		}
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
		onBlur,
		onSubmit: () => form.submitOnKey(platform.events.none()),
		...attachments,
	});
</script>

<Part tag="input" bind:ref state={numberField.state} {...own} user={rest} />
