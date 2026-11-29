<!--
  @component
  The native input control in the number field. Renders an `<input>` element.
-->
<script module lang="ts">
	import type { KeyTarget } from "@sohedra/primitives-core/number-field";
	import { BROWSER } from "esm-env";

	import { userAgent } from "../../foundation/kernel/index.js";

	/**
	 * The software keyboard to ask for. iOS's numeric keyboard has neither a decimal nor a minus
	 * key: there the decimal keyboard serves fields that can't go negative, the text keyboard the
	 * others.
	 */
	function inputModeFor(minWithDefault: number): "numeric" | "decimal" | "text" {
		if (!BROWSER || !userAgent.os.ios) {
			return "numeric";
		}
		return minWithDefault >= 0 ? "decimal" : "text";
	}

	/** The input's text and selection, as the store's key and paste intents read them. */
	function selectionOf(input: HTMLInputElement, text: string): KeyTarget {
		return { text, selectionStart: input.selectionStart, selectionEnd: input.selectionEnd };
	}
</script>

<script lang="ts">
	import { flushSync, untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";
	import type {
		ClipboardEventHandler,
		FocusEventHandler,
		FormEventHandler,
		KeyboardEventHandler,
	} from "svelte/elements";
	import { on } from "svelte/events";

	import { attachFocusTarget, fieldValidationProps } from "../../foundation/form/index.js";
	import {
		activeElement,
		attachmentProps,
		getKeyInput,
		ownerDocument,
		Part,
	} from "../../foundation/kernel/index.js";
	import { numberFieldStateMapping } from "./number-field-attributes.js";
	import { NumberFieldRootContext } from "./number-field-context.js";
	import type { NumberFieldInputProps } from "./number-field-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: NumberFieldInputProps = $props();

	// 2. Store and context
	const numberField = NumberFieldRootContext.get("NumberField.Input");
	const entry = numberField.textEntry;

	// 3. Shared behaviours
	// Last in the merge chain: it sees the user's `aria-describedby`.
	const validation = fieldValidationProps(numberField.field, numberField.labelable, numberField);

	// 4. Own wiring
	// Typed text goes to the store, and text it rejects (an invalid character) or ignores is set
	// back in the element.
	const oninput: FormEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		entry.change(input.value, event, { prevented: event.defaultPrevented });
		const text = untrack(() => numberField.inputValue);
		if (input.value !== text) {
			input.value = text;
		}
	};

	const onfocus: FocusEventHandler<HTMLInputElement> = (event) => {
		numberField.inputFocusIn({ prevented: event.defaultPrevented });
	};

	const onblur: FocusEventHandler<HTMLInputElement> = (event) => {
		numberField.inputFocusOut(event, { prevented: event.defaultPrevented });
	};

	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		const key = getKeyInput(event);
		// Safari's `isComposing` is unreliable; 229 is the composition key code.
		const composing = key.composing || event.keyCode === 229;
		const text = untrack(() => numberField.inputValue);
		const handled = entry.keyDown({ ...key, composing }, selectionOf(input, text), event, {
			prevented: event.defaultPrevented,
		});
		if (handled) {
			// Keeps the character out of the text and the caret in place.
			event.preventDefault();
			event.stopPropagation();
		}
	};

	const onpaste: ClipboardEventHandler<HTMLInputElement> = (event) => {
		const input = event.currentTarget;
		// `null`: the clipboard could not be read.
		let pasted: string | null;
		try {
			pasted = event.clipboardData?.getData("text/plain") ?? "";
		} catch {
			pasted = null;
		}
		const text = untrack(() => numberField.inputValue);
		const caret = entry.clipboardPaste(
			pasted,
			selectionOf(input, text),
			event,
			{ prevented: event.defaultPrevented },
			() => event.preventDefault(),
		);
		if (caret !== null) {
			// Writing the text drops the caret at its end: put it back after the pasted text.
			flushSync();
			input.setSelectionRange(caret, caret);
		}
	};

	/** Keeps the element's text and default in step with the store's text. */
	const attachValue: Attachment<HTMLElement> = (element) => {
		const input = element as HTMLInputElement;
		// The element shows the store's text before the field's change watcher reads it.
		$effect.pre(() => {
			const text = numberField.inputValue;
			if (!("defaultValue" in input)) {
				return;
			}
			// Unchanged text isn't rewritten, which keeps the caret.
			if (input.value !== text) {
				input.value = text;
			}
			// The default follows the text, so a native form reset keeps it until the store restores
			// `defaultValue`. Set after `value`: on an input whose value was never set, a new default
			// replaces the value and moves the caret to the start.
			if (input.defaultValue !== text) {
				input.defaultValue = text;
			}
		});
	};

	/** Wheel scrubbing while the input is focused. */
	const attachWheel: Attachment<HTMLElement> = (element) => {
		// The wheel listener exists while wheel scrubbing is allowed and the field is interactive.
		$effect(() => {
			if (!numberField.allowWheelScrub || numberField.disabled || numberField.readOnly) {
				return;
			}
			// Not passive: the page must not scroll while the wheel steps.
			return on(
				element,
				"wheel",
				(event) => {
					const modifiers = { altKey: event.altKey, shiftKey: event.shiftKey };
					const source = {
						zoom: event.ctrlKey,
						focused: activeElement(ownerDocument(element)) === element,
					};
					if (entry.wheel(event.deltaX, event.deltaY, modifiers, event, source)) {
						event.preventDefault();
					}
				},
				{ passive: false },
			);
		});
	};

	const attachments = attachmentProps(
		attachFocusTarget(numberField.link),
		attachValue,
		numberField.attachInput,
		attachWheel,
	);

	// The server renders the text; in the browser `attachValue` owns it.
	const serverValue = $derived(BROWSER ? undefined : { value: numberField.inputValue });
</script>

<Part
	tag="input"
	bind:ref
	state={numberField.state}
	attrs={numberFieldStateMapping}
	id={numberField.controlId.value}
	form={numberField.form}
	required={numberField.required}
	disabled={numberField.disabled}
	readonly={numberField.readOnly}
	inputmode={inputModeFor(numberField.minWithDefault)}
	{...serverValue}
	type="text"
	autocomplete="off"
	autocorrect="off"
	spellcheck="false"
	aria-roledescription="Number field"
	aria-invalid={!numberField.disabled && numberField.field.invalid ? true : undefined}
	aria-labelledby={numberField.labelable.labelId}
	{oninput}
	{onfocus}
	{onblur}
	{onkeydown}
	{onpaste}
	{...attachments}
	user={rest}
	after={validation}
/>
