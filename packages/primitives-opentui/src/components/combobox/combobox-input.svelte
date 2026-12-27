<!--
  @component
  A text input to search for items in the list. Renders an `<input>` element.
-->
<script lang="ts">
	import type { InputRenderable, KeyEvent, MouseEvent, ScrollBoxRenderable } from "@opentui/core";
	import {
		createChangeEventDetails,
		REASONS,
		watch,
	} from "@sohedra/primitives-core/foundation/kernel";
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";
	import { untrack } from "svelte";

	import { useEscapeClaim } from "../../foundation/dismiss/index.js";
	import { FormContext } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		DirectionContext,
		Part,
		type Props,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import {
		ComboboxChipsContext,
		ComboboxPositionerContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import { comboboxInputKeyDown } from "./combobox-input-keys.js";
	import type { ComboboxInputProps } from "./combobox-types.js";

	/** The platform's own limit cuts a longer text without a word. */
	const LONGEST_TEXT = 100_000;

	// 1. Props
	let {
		disabled: disabledProp = false,
		ref = $bindable(null),
		...rest
	}: ComboboxInputProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Input");
	const insidePositioner = ComboboxPositionerContext.getOr(null) !== null;
	const form = FormContext.current();
	const chips = ComboboxChipsContext.getOr(null);
	const direction = DirectionContext.current();

	const disabled = $derived(combobox.disabled || disabledProp);
	const insidePopup = $derived(insidePositioner || combobox.inline);

	// 4. Own wiring
	const { events, focus } = usePlatform();
	let input: InputRenderable | null = null;
	const shown = $derived(combobox.inputText);

	/** A typed edit the owner accepted starts the list from the top. */
	function resetScroll() {
		const { list } = combobox.elements;
		// Boundary: Combobox.List is a scrollbox, or what a `render` snippet put in its place.
		const scroller = list?.renderable as Partial<ScrollBoxRenderable> | undefined;
		if (scroller?.scrollTop) scroller.scrollTop = 0;
	}
	function onInput(text: string) {
		// OpenTUI also tells of a text that was written, and hands a typed one over without its key.
		if (text === shown) return;
		// OpenTUI has no field that can't be typed in.
		if (combobox.readOnly) {
			if (input) input.value = shown;
			return;
		}
		if (combobox.inputEditing.edit(text, { typed: true, disabled }, events.none())) resetScroll();
		if (input && input.value !== shown) input.value = shown;
	}
	function onKeyDown(event: KeyEvent) {
		if (!input || !combobox.elements.input) return;
		// In a grid with nothing highlighted, Left and Right move the caret in the text.
		const isCaretKey = event.name === "left" || event.name === "right";
		if (!combobox.grid || combobox.activeIndex !== null || !isCaretKey) {
			listTriggerKeyDown(combobox, combobox.elements.input, event);
		}
		comboboxInputKeyDown(combobox, event, {
			input,
			chips,
			disabled,
			hasText: input.value !== "",
			caretAtStart: input.cursorOffset === 0,
			rtl: direction.direction === "rtl",
		});
	}
	function onMouseDown(event: MouseEvent) {
		const element = combobox.elements.input;
		if (event.button !== 0 || disabled || !combobox.openOnInputClick || !element) return;
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.inputPress, event, element), {
			eventType: "mousedown",
		});
	}

	/** Whether Escape on the input empties the closed combobox, before it closes a popup around that. */
	const clearsOnEscape = $derived.by(() => {
		if (combobox.popup.mounted || combobox.inline || disabled || !combobox.interactive)
			return false;
		return combobox.mode === "none" ? combobox.inputText !== "" : combobox.hasSelectedValue;
	});
	useEscapeClaim(() => clearsOnEscape && focus.record.element === combobox.elements.input);

	// The input, and where it sits; an input inside the popup starts blank. The field focuses it.
	const attachments = attachmentProps((element: OpenTUIElement) => {
		const inside = untrack(() => insidePopup);
		untrack(() => {
			if (inside && !combobox.inputQuery.hasInputValue) {
				combobox.steps.setInputValue("", createChangeEventDetails(REASONS.none, events.none()));
			}
			combobox.elements.setInput(element, inside);
		});
		// Boundary: the element is an `<input>`, or what a `render` snippet put in its place.
		const renderable = element.renderable as InputRenderable;
		input = renderable;
		// OpenTUI leaves the keys with a text field that takes no focus any more.
		watch(
			() => disabled,
			(isDisabled) => {
				if (isDisabled) renderable.blur();
			},
		);
		return () => {
			input = null;
			untrack(() => combobox.elements.setInput(null, inside));
		};
	});
	const own: Props = $derived({
		value: shown,
		focusable: !disabled,
		maxLength: LONGEST_TEXT,
		onInput,
		onKeyDown,
		onMouseDown,
		onFocus: () => combobox.inputEditing.focused(),
		onBlur: () => combobox.inputEditing.blurred(),
		// An input in the popup only searches: it is no part of the form around the combobox.
		onSubmit: () => insidePositioner || form.requestSubmit(events.none()),
		...attachments,
	});
</script>

<Part
	tag="input"
	bind:ref
	state={combobox.inputState({ disabled, insidePopup: insidePositioner })}
	{...own}
	user={rest}
/>
