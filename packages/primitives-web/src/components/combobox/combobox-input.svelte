<!--
  @component
  A text input to search for items in the list. Renders an `<input>` element.
-->
<script lang="ts">
	import { REASONS, sohedraId, Timeout } from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";
	import type {
		CompositionEventHandler,
		FocusEventHandler,
		FormEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { useDismissTrigger } from "../../foundation/dismiss/index.js";
	import { useOpenMethod } from "../../foundation/focus/index.js";
	import {
		attachFocusTarget,
		FieldRootContext,
		fieldValidationProps,
	} from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		createChangeEventDetails,
		DirectionContext,
		webPlatform,
		getTarget,
		isTypeableElement,
		isVirtualPointerEvent,
		mergePropsN,
		Part,
		type Props,
		userAgent,
		webScheduler,
	} from "../../foundation/kernel/index.js";
	import { useListNavigationTrigger } from "../../foundation/list/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import {
		ComboboxChipsContext,
		ComboboxPositionerContext,
		ComboboxRootContext,
	} from "./combobox-context.js";
	import { useComboboxDismissButton } from "./combobox-dismiss-button.js";
	import { renderedControlField } from "./combobox-input-field.js";
	import { clearHighlight, comboboxInputKeyDown } from "./combobox-input-keys.js";
	import { resetListScroll } from "./combobox-list-scroll.js";
	import type { ComboboxInputProps } from "./combobox-types.js";

	// 1. Props
	let {
		id: idProp,
		disabled: disabledProp = false,
		ref = $bindable(null),
		...rest
	}: ComboboxInputProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Input");
	const insidePositioner = ComboboxPositionerContext.getOr(null) !== null;
	// A field-aware control the `render` snippet renders leaves the field to the combobox.
	FieldRootContext.set(renderedControlField(combobox.field, insidePositioner));
	const chips = ComboboxChipsContext.getOr(null);
	const direction = DirectionContext.current();

	const disabled = $derived(combobox.disabled || disabledProp);
	const insidePopup = $derived(insidePositioner || combobox.inline);
	const id = $derived(idProp ?? (insidePopup ? sohedraId(uid) : combobox.id));

	// 3. Shared behaviours
	// The input is the list's reference: its keys move the virtual highlight, Escape closes the
	// popup, and how a press arrives is recorded for the popup's initial focus.
	const listNavigation = useListNavigationTrigger(combobox);
	// An inline list has no popup to dismiss: Escape reaches the page.
	const dismiss = useDismissTrigger(() => ({ popup: combobox.popup, enabled: !combobox.inline }));
	const openMethod = useOpenMethod(() => ({ popup: combobox.popup }));
	const validation = fieldValidationProps(combobox.field, combobox.labelable, {
		get disabled() {
			return disabled;
		},
	});
	// The hidden button before the input, while a focus trap holds the popup.
	const dismissButton = useComboboxDismissButton(combobox, "start");

	// 4. Own wiring
	// Local state: the text of an input method composition, which isn't committed until it ends.
	let composingValue: string | null = $state(null);
	// Local bookkeeping: a composition in progress, the inline highlight a refocus restores, the
	// press's pointer type and the touch opening's delay.
	let composing = false;
	let lastActiveIndex: number | null = null;
	let pressType: string | undefined;
	const touchOpenTimeout = new Timeout(webScheduler);

	const shown = $derived(composingValue ?? combobox.inputText);

	// A controlled owner can decline an edit: the input shows the value it keeps.
	function syncShownValue(input: HTMLInputElement) {
		if (input.value !== shown) {
			input.value = shown;
		}
	}

	// A typed edit the owner accepted starts the list from the top.
	function resetScrollAfterTyping() {
		const list = combobox.elements.list as Element | null;
		if (list) {
			resetListScroll(list, combobox.popup.popupElement as Element | null);
		}
	}

	function openOnInput(trimmed: string, typed: boolean, event: Event) {
		if (combobox.readOnly || disabled || !trimmed || !typed) {
			return;
		}
		combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.inputChange, event));
		// With `autoHighlight`, the combobox highlights the first match.
		if (!combobox.autoHighlight) {
			clearHighlight(combobox, event);
		}
	}

	function handleInput(event: Event & { currentTarget: HTMLInputElement }) {
		const input = event.currentTarget;
		const value = input.value;
		const open = combobox.popup.open;
		// Autofill may omit `inputType` (Chrome) or report `insertReplacementText` (Firefox).
		const inputType = event instanceof InputEvent ? event.inputType : undefined;
		const typed = composing || !(!inputType || inputType === "insertReplacementText");
		// During a composition only the shown text follows, so the list isn't filtered early.
		if (composing) {
			composingValue = value;
			if (value === "" && !combobox.openOnInputClick && !combobox.inputInsidePopup) {
				combobox.steps.requestOpen(false, createChangeEventDetails(REASONS.inputClear, event));
			}
			const trimmed = value.trim();
			openOnInput(trimmed, typed, event);
			if (open && combobox.activeIndex !== null && !(combobox.autoHighlight && trimmed !== "")) {
				clearHighlight(combobox, event);
			}
			return;
		}
		const details = createChangeEventDetails(REASONS.inputChange, event);
		combobox.steps.setInputValue(value, details, { typed, edit: true });
		if (!details.isCanceled && typed) {
			resetScrollAfterTyping();
		}
		syncShownValue(input);
		if (details.isCanceled) {
			return;
		}
		openOnInput(value.trim(), typed, event);
		// Typing returns virtual focus to the input.
		if (open && combobox.activeIndex !== null && !combobox.autoHighlight) {
			clearHighlight(combobox, event);
		}
	}

	const oninput: FormEventHandler<HTMLInputElement> = (event) => {
		untrack(() => handleInput(event));
	};
	const oncompositionstart: CompositionEventHandler<HTMLInputElement> = (event) => {
		// Some Android keyboards treat all typing as one composition.
		if (!userAgent.os.android) {
			composing = true;
			composingValue = event.currentTarget.value;
		}
	};
	const oncompositionend: CompositionEventHandler<HTMLInputElement> = (event) => {
		composing = false;
		composingValue = null;
		const input = event.currentTarget;
		untrack(() => {
			const details = createChangeEventDetails(REASONS.inputChange, event);
			combobox.steps.setInputValue(input.value, details, { typed: true });
			if (!details.isCanceled) {
				resetScrollAfterTyping();
			}
			syncShownValue(input);
		});
	};
	const onfocus: FocusEventHandler<HTMLInputElement> = () => {
		combobox.link.focus();
		untrack(() => {
			// An inline list restores its highlight on refocus within the same opening.
			const index = lastActiveIndex;
			lastActiveIndex = null;
			if (combobox.inline && index != null && Object.hasOwn(combobox.values, index)) {
				combobox.setIndices({ activeIndex: index });
			}
		});
	};
	const onblur: FocusEventHandler<HTMLInputElement> = () => {
		combobox.steps.blurred();
		untrack(() => {
			const activeIndex = combobox.activeIndex;
			if (combobox.inline && activeIndex !== null && combobox.autoHighlight !== "always") {
				// A closing dialog blurs the input while its hidden list holds the ended opening's
				// highlight: nothing is saved then.
				lastActiveIndex = combobox.highlight.hidden ? null : activeIndex;
				combobox.setIndices({ activeIndex: null });
			}
		});
	};
	const onkeydown: KeyboardEventHandler<HTMLInputElement> = (event) => {
		pressType = undefined;
		comboboxInputKeyDown(combobox, event, { chips, disabled, rtl: direction.direction === "rtl" });
	};
	// In a grid with nothing highlighted, Left and Right move the caret in the query.
	const gridCaretKeyDown = (event: KeyboardEvent & { preventSohedraHandler?: () => void }) => {
		const caretKey = event.key === "ArrowLeft" || event.key === "ArrowRight";
		if (combobox.grid && combobox.activeIndex == null && caretKey) {
			event.preventSohedraHandler?.();
		}
	};

	// A press opens the popup (on `mousedown`, never toggling closed); a touch outside the popup
	// waits a little, so the software keyboard settles the layout first.
	function openFromPress(event: MouseEvent, target: HTMLElement) {
		const details = createChangeEventDetails(REASONS.inputPress, event, target);
		const open = () => combobox.steps.requestOpen(true, details, { eventType: "mousedown" });
		if (pressType === "touch" && !combobox.inputInsidePopup) {
			touchOpenTimeout.start(100, open);
		} else {
			open();
		}
	}
	const onpointerdown: PointerEventHandler<HTMLInputElement> = (event) => {
		const mouseLike = event.pointerType === "mouse" || event.pointerType === "pen";
		pressType = mouseLike && isVirtualPointerEvent(event) ? "virtual" : event.pointerType;
	};
	const onmousedown: MouseEventHandler<HTMLInputElement> = (event) => {
		if (event.button !== 0) {
			return;
		}
		const target = getTarget(event) as Element | null;
		const currentTarget = event.currentTarget;
		if (isTypeableElement(target) || pressType === "virtual") {
			openFromPress(event, (isTypeableElement(target) ? target : currentTarget) as HTMLElement);
			return;
		}
		webScheduler.frame(() => openFromPress(event, currentTarget));
	};
	const press = $derived(
		!combobox.disabled && combobox.openOnInputClick ? { onpointerdown, onmousedown } : undefined,
	);

	// Before the input is attached (server rendering, hydration) it is assumed to be an input.
	const aria = $derived.by((): Props => {
		const element = combobox.elements.input as HTMLElement | null;
		const treatAsInput = element == null || element.tagName === "INPUT";
		const expanded = combobox.expanded;
		const props: Props = treatAsInput
			? { autocomplete: "off", spellcheck: "false", autocorrect: "off", autocapitalize: "none" }
			: {};
		// A non-input control has combobox semantics only while the list is exposed.
		if (treatAsInput || expanded) {
			const list = combobox.elements.list as HTMLElement | null;
			props.role = "combobox";
			props["aria-expanded"] = expanded ? "true" : "false";
			props["aria-haspopup"] = combobox.grid ? "grid" : "listbox";
			props["aria-controls"] = expanded ? list?.id || undefined : undefined;
			// The highlighted item's id, by index as its Item names it (a virtualized one too).
			const activeIndex = combobox.activeIndex;
			props["aria-activedescendant"] =
				expanded && activeIndex !== null ? `${combobox.id}-${activeIndex}` : undefined;
			// A read-only combobox offers no completion.
			props["aria-autocomplete"] = combobox.readOnly ? "none" : combobox.ariaAutocomplete;
		}
		return props;
	});

	// The input, and where it sits; an input inside the popup starts blank. The field focuses it.
	const attachments = attachmentProps<HTMLElement>(
		attachRef<HTMLElement>(
			(element) => {
				const inside = untrack(() => insidePopup);
				untrack(() => {
					if (inside && !combobox.inputQuery.hasInputValue) {
						combobox.steps.setInputValue(
							"",
							createChangeEventDetails(REASONS.none, webPlatform.events.none()),
						);
					}
				});
				combobox.elements.setInput(element, inside);
			},
			() => combobox.elements.input as HTMLElement | null,
		),
		attachFocusTarget(combobox.link),
		(element) => {
			// The element's default follows the shown text, so a native form reset doesn't blank it.
			$effect(() => {
				if (element instanceof HTMLInputElement) {
					element.defaultValue = shown;
				}
			});
		},
	);

	// The list's keys, the grid's caret keys, Escape, the open method, the presses and the
	// input's own handlers share events, so they are merged here, in this order.
	const own = $derived(
		mergePropsN([
			listNavigation.props,
			{ onkeydown: gridCaretKeyDown },
			dismiss.props,
			openMethod.props,
			press,
			aria,
			{ oninput, oncompositionstart, oncompositionend, onfocus, onblur, onkeydown },
			attachments,
		]),
	);

	// A close (also a controlled one, which no handler sees) ends the opening whose inline
	// highlight a refocus restores.
	$effect(() => {
		if (!combobox.popup.open) {
			lastActiveIndex = null;
		}
	});
	// The touch opening's delay never outlives the input.
	$effect(() => () => touchOpenTimeout.clear());
</script>

{#if dismissButton.rendered && (!insidePopup || combobox.modal)}<span {...dismissButton.props}
	></span>{/if}<Part
	tag="input"
	bind:ref
	state={combobox.inputState({ disabled, insidePopup: insidePositioner })}
	attrs={comboboxControlStateMapping}
	{...own}
	value={shown}
	aria-readonly={combobox.readOnly || undefined}
	aria-required={combobox.required || undefined}
	aria-labelledby={combobox.labelable.labelId}
	{disabled}
	readonly={combobox.readOnly}
	required={combobox.mode === "none" ? combobox.required : undefined}
	form={combobox.form.formId}
	name={combobox.inputOwnsFormValue && !insidePositioner ? combobox.form.name : undefined}
	{id}
	user={rest}
	after={insidePositioner ? undefined : validation}
/>
