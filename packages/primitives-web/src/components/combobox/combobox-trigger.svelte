<!--
  @component
  A button that opens the popup. Renders a `<button>` element.
-->
<script lang="ts">
	import { ComboboxTriggerStore, getComboboxPopupId } from "@sohedra/primitives-core/combobox";
	import { REASONS, sohedraId, Timeout } from "@sohedra/primitives-core/foundation/kernel";
	import { untrack } from "svelte";
	import type {
		FocusEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { useTypeahead } from "../../foundation/collection/index.js";
	import { useOpenMethod } from "../../foundation/focus/index.js";
	import { attachFocusTarget, fieldValidationProps } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		contains,
		createChangeEventDetails,
		isHTMLElement,
		mergePropsN,
		Part,
		stopEvent,
		webScheduler,
	} from "../../foundation/kernel/index.js";
	import { useListTriggerPress } from "../../foundation/list/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxTriggerProps } from "./combobox-types.js";

	// 1. Props
	let {
		id: idProp,
		nativeButton = true,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: ComboboxTriggerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Trigger");
	const trigger = new ComboboxTriggerStore(() => ({ id: idProp, disabled }), {
		combobox,
		defaultId: sohedraId(uid),
	});
	trigger.connect();

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled: trigger.disabled, native: nativeButton }));
	const validation = fieldValidationProps(combobox.field, combobox.labelable, trigger);
	const openMethod = useOpenMethod(() => ({ popup: combobox.popup }));
	// Typing on a closed trigger selects; focus moving between the trigger and the popup keeps a
	// typing session going.
	const typeahead = useTypeahead({
		get triggerElement() {
			return combobox.elements.trigger;
		},
		popup: combobox.popup,
		typeaheadKeyDown: combobox.typeaheadKeyDown,
		typeaheadFocusOut: combobox.typeaheadFocusOut,
	});
	// A press opens or closes the popup; one that opened it and is released outside, while the
	// input is inside the popup, cancels the opening.
	const listPress = useListTriggerPress({
		popup: combobox.popup,
		get triggerElement() {
			return combobox.elements.trigger;
		},
		pressOpen: () => combobox.pressOpen(),
		// The popup belongs to the reference element: the trigger once a pointer pressed it.
		changeTrigger: () => untrack(() => combobox.elements.reference),
		releasePress: (event, source) => combobox.triggerReleased(event, source),
	});

	// 4. Own wiring
	// Local bookkeeping: the press's pointer type, and the forced mount after focus.
	let pressType: string | undefined;
	const focusTimeout = new Timeout(webScheduler);

	const onfocus: FocusEventHandler<HTMLElement> = () => {
		combobox.link.focus();
		if (!untrack(() => trigger.disabled)) {
			focusTimeout.start(0, combobox.forceMount);
		}
	};
	const onblur: FocusEventHandler<HTMLElement> = (event) => {
		// Focus moving into the popup isn't a blur of the combobox.
		const positioner = combobox.popup.positionerElement as Element | null;
		if (!contains(positioner, event.relatedTarget as Element | null)) {
			combobox.steps.blurred();
		}
	};
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		pressType = event.pointerType;
	};
	// The items register, so the selected item is highlighted on opening; an outside input keeps
	// focus, and the trigger becomes the popup's reference.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		untrack(() => {
			if (trigger.disabled) {
				return;
			}
			const insidePopup = combobox.inputInsidePopup;
			if (!insidePopup) {
				combobox.elements.referTrigger();
			}
			combobox.forceMount();
			const input = combobox.elements.input;
			if (pressType !== "touch" && isHTMLElement(input)) {
				input.focus();
				if (!insidePopup) {
					event.preventDefault();
				}
			}
		});
	};
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key === "ArrowDown" || event.key === "ArrowUp") {
			stopEvent(event);
			combobox.steps.requestOpen(true, createChangeEventDetails(REASONS.listNavigation, event));
			const input = untrack(() => combobox.elements.input);
			if (isHTMLElement(input)) {
				input.focus();
			}
		}
	};

	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			(element) => combobox.elements.setTrigger(element),
			() => combobox.elements.trigger as HTMLElement | null,
		),
		attachFocusTarget(combobox.link),
	);

	// The open method, the trigger's own handlers, the press and typing share events
	// (`onkeydown`, `onmousedown`, `onclick`), so they are merged here, in this order.
	const own = $derived(
		mergePropsN([
			openMethod.props,
			{ onfocus, onblur, onpointerdown, onmousedown, onkeydown },
			combobox.disabled ? undefined : listPress.press,
			listPress.release,
			typeahead.props,
			attachments,
		]),
	);

	// While the input is inside the popup, the trigger is the combobox: it controls the popup (its
	// rendered element's id, a `render` snippet's too; the default stands in until it mounts),
	// else the list.
	const inside = $derived(combobox.inputInsidePopup);
	const controls = $derived.by(() => {
		if (!combobox.popup.open) {
			return undefined;
		}
		if (inside) {
			const rendered = combobox.popup.popupElement?.id;
			return rendered || (combobox.popup.popupId ?? getComboboxPopupId(combobox.id));
		}
		return (combobox.elements.list as HTMLElement | null)?.id || undefined;
	});

	// Pending timers never outlive the trigger.
	$effect(() => () => focusTimeout.clear());
</script>

<Part
	tag="button"
	bind:ref
	state={trigger.state}
	attrs={comboboxControlStateMapping}
	{...own}
	id={trigger.id}
	tabindex={inside ? 0 : -1}
	role={inside ? "combobox" : undefined}
	aria-expanded={combobox.popup.open}
	aria-haspopup={inside ? "dialog" : "listbox"}
	aria-controls={controls}
	aria-required={inside ? combobox.required || undefined : undefined}
	aria-readonly={inside ? combobox.readOnly || undefined : undefined}
	aria-labelledby={combobox.labelledBy}
	user={rest}
	after={[validation, button.after]}
/>
