<!--
  @component
  A text input to search for items in the list. Renders an `<input>` element.
-->
<script lang="ts">
	import {
		createChangeEventDetails,
		REASONS,
		watch,
	} from "@sohedra/primitives-core/foundation/kernel";
	import {
		keyboard,
		type LynxElement,
		type LynxElements,
		type LynxEvent,
		type LynxKeyEvent,
		type LynxTouchEvent,
		systemInfo,
	} from "@sohedra/svelte-lynx";
	import { untrack } from "svelte";

	import { FormContext } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		DirectionContext,
		isPhone,
		keepLayout,
		lynxPlatform,
		mergePropsN,
		Part,
		type Props,
		useFocusRecord,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import {
		ComboboxChipsContext,
		ComboboxPositionerContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import { comboboxInputKeyDown, pressHighlighted } from "./combobox-input-keys.js";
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
	const { events } = lynxPlatform;
	// Asked from now on: a keyboard that is already opening isn't heard of, and the popup would cover it.
	untrack(() => keyboard.current);
	/** The text an input method composes, which isn't committed until it ends. */
	let composed: string | null = $state(null);
	const shown = $derived(composed ?? combobox.inputText);
	/** Writes the combobox's text to the field, whose attribute may have it already. */
	function writeText() {
		void combobox.elements.input?.invoke("setValue", { value: combobox.inputText });
	}
	// A text being composed goes once the combobox takes another one, or its popup closes.
	watch([() => combobox.inputText, () => combobox.popup.open], () => {
		if (composed === null) return;
		composed = null;
		writeText();
	});

	/** A typed edit the owner accepted starts the list from the top. */
	function resetScroll() {
		const { list } = combobox.elements;
		void list?.invoke("scrollTo", { offset: 0, smooth: false }).catch(() => {});
	}
	const oninput: LynxElements["input"]["oninput"] = (event) => {
		const { value, isComposing = false } = event.detail;
		// Lynx also tells of a text that was written. One composed is taken over as it was.
		if (composed === null && value === shown) return;
		// An Android keyboard takes all typing for one composition.
		if (isComposing && systemInfo.platform === "iOS") {
			composed = value;
			combobox.inputEditing.compose(value, { typed: true, disabled }, event);
			return;
		}
		composed = null;
		if (combobox.inputEditing.edit(value, { typed: true, disabled }, event)) resetScroll();
		if (combobox.inputText !== value) writeText();
	};
	const textFacts = () => ({
		disabled,
		hasText: shown !== "",
		// Only the user moves the caret on Lynx.
		caretAtStart: false,
		rtl: direction.direction === "rtl",
	});
	/** Whether the last key was an Enter that took an item: a desktop then also confirms the text. */
	let isAnswered = false;
	const onconfirm: LynxElements["input"]["onconfirm"] = (event) => {
		if (isAnswered) return;
		const enter = {
			key: "Enter",
			composing: false,
			shiftKey: false,
			ctrlKey: false,
			altKey: false,
			metaKey: false,
		};
		const press = combobox.inputEditing.enter(enter, {
			...textFacts(),
			chips: chips?.size ?? null,
		});
		if (press === "select") pressHighlighted(combobox, event);
		if (press === "close") {
			combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.none, event));
		}
		// An input in the popup only searches: it is no part of the form around the combobox.
		if (!insidePositioner && press !== "select" && press !== "block") form.requestSubmit(event);
	};
	function ontap(event: LynxTouchEvent) {
		if (disabled || !combobox.openOnInputClick) return;
		combobox.steps.requestOpen(
			true,
			createChangeEventDetails(REASONS.inputPress, event, event.currentTarget),
			{ eventType: "click" },
		);
	}
	function onfocus() {
		if (!insidePopup) combobox.link.focus();
		combobox.inputEditing.focused();
	}
	function onblur() {
		// Inside the popup the field is in use until that closes.
		if (!insidePopup) combobox.steps.blurred();
		combobox.inputEditing.blurred();
	}
	function onkeydown(event: LynxKeyEvent) {
		isAnswered = event.key === "Enter" && combobox.popup.open && combobox.activeIndex !== null;
		// In a grid with nothing highlighted, Left and Right move the caret in the text.
		const isCaretKey = event.key === "ArrowLeft" || event.key === "ArrowRight";
		if (!combobox.grid || combobox.activeIndex !== null || !isCaretKey) {
			listTriggerKeyDown(combobox, event.currentTarget as LynxElement, event);
		}
		comboboxInputKeyDown(combobox, event, { ...textFacts(), chips });
	}
	const record = useFocusRecord();

	// The input, and where it sits; an input inside the popup starts blank. The field focuses it.
	const attachments = attachmentProps((element: LynxElement) => {
		const inside = untrack(() => insidePopup);
		untrack(() => {
			if (inside && !combobox.inputQuery.hasInputValue) {
				combobox.steps.setInputValue("", createChangeEventDetails(REASONS.none, events.none()));
			}
			combobox.elements.setInput(element, inside);
		});
		return () => {
			untrack(() => combobox.elements.setInput(null, inside));
		};
	});
	// A phone sends the page no key.
	const handlers = mergePropsN([
		{ oninput, onconfirm, ontap, onfocus, onblur, onlayoutchange: keepLayout },
		isPhone() ? {} : { ...record.props, onkeydown },
		attachments,
	]);
	const own: Props = $derived({
		// Not the composed text: writing to the field ends the composition.
		value: combobox.inputText,
		// In a popup too high for its room, the list alone gives way.
		style: insidePositioner ? "flex-shrink: 0" : undefined,
		disabled,
		readonly: combobox.readOnly,
		maxlength: LONGEST_TEXT,
		"confirm-type": form.isNull || insidePositioner ? "done" : "go",
		// Combobox.InputGroup around it leaves focus alone.
		"ignore-focus": false,
		...handlers,
	});
</script>

<Part
	tag="input"
	bind:ref
	state={combobox.inputState({ disabled, insidePopup: insidePositioner })}
	attrs={comboboxControlStateMapping}
	{...own}
	user={rest}
/>
