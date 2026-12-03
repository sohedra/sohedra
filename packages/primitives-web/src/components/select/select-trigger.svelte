<!--
  @component
  A button that opens the select popup. Renders a `<button>` element.
-->
<script module lang="ts">
	// What the trigger forwards to its select: it carries no payload.
	const NO_PAYLOAD = { payload: undefined };

	// The trigger's role after the user's props: a `render` snippet keeps it a combobox.
	const COMBOBOX = { role: "combobox" };
</script>

<script lang="ts">
	import { REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { useTriggerRegistration } from "@sohedra/primitives-core/foundation/popup";
	import { SelectTriggerStore } from "@sohedra/primitives-core/select";
	import type { FocusEventHandler, MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { useTypeahead } from "../../foundation/collection/index.js";
	import { useDismissTrigger } from "../../foundation/dismiss/index.js";
	import { getPopupFocusElement, useOpenMethod } from "../../foundation/focus/index.js";
	import { attachFocusTarget, fieldValidationProps } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		contains,
		createChangeEventDetails,
		getInteractionEventType,
		getTarget,
		isTypeableElement,
		isVirtualPointerEvent,
		mergePropsN,
		ownerDocument,
		Part,
		type Props,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useListNavigationTrigger } from "../../foundation/list/index.js";
	import { isMouseWithinBounds } from "../../foundation/popup/index.js";
	import { selectTriggerStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectTriggerProps } from "./select-types.js";

	// 1. Props
	let {
		id: idProp,
		disabled = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: SelectTriggerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Trigger");
	const trigger = new SelectTriggerStore<WebTypes>(() => ({ id: idProp, disabled }), {
		select,
		defaultId: sohedraId(uid),
	});
	trigger.connect();

	// 3. Shared behaviours
	useTriggerRegistration<WebTypes, typeof NO_PAYLOAD>(() => ({
		popup: select.popup,
		id: trigger.id,
		element: select.triggerElement,
		data: NO_PAYLOAD,
	}));
	const button = useButton(() => ({ disabled: trigger.disabled, native: nativeButton }));
	const openMethod = useOpenMethod(() => ({ popup: select.popup }));
	const dismiss = useDismissTrigger(() => ({ popup: select.popup }));
	// Typing jumps to an item; the keys open the list and move its highlight.
	const typeahead = useTypeahead(select);
	const listNavigation = useListNavigationTrigger(select);
	const validation = fieldValidationProps(select.field, select.labelable, trigger);

	// 4. Own wiring
	// Local bookkeeping: the press's pointer type (`virtual` for a screen reader's), the pending
	// open of a mouse press, and the release listener of a press that opens.
	let pressType: string | undefined;
	let cancelPressFrame: (() => void) | null = null;
	let removeMouseUp: (() => void) | null = null;

	// A press that opened the popup and is released outside the trigger and the popup cancels it.
	function onDocumentMouseUp(event: MouseEvent) {
		removeMouseUp = null;
		const element = select.triggerElement as HTMLElement | null;
		const target = getTarget(event) as Element | null;
		if (
			!element ||
			contains(element, target) ||
			contains(select.popup.positionerElement as Element | null, target) ||
			isMouseWithinBounds(event, element)
		) {
			return;
		}
		select.popup.setOpen(false, createChangeEventDetails(REASONS.cancelOpen, event));
	}

	// Presses open on `mousedown`; a click without a pointer (a key, a program) on `click`.
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		const mouseLike = event.pointerType === "mouse" || event.pointerType === "pen";
		pressType = mouseLike && isVirtualPointerEvent(event) ? "virtual" : event.pointerType;
	};
	const onpressdown: MouseEventHandler<HTMLElement> = (event) => {
		if (event.button !== 0) {
			return;
		}
		const element = event.currentTarget;
		const next = select.pressOpen({
			press: "mousedown",
			isAnchor: select.popup.anchorElement === element,
		});
		const target = getTarget(event) as Element | null;
		const typeable = isTypeableElement(target);
		const details = createChangeEventDetails(
			REASONS.triggerPress,
			event,
			(typeable ? target : element) as HTMLElement,
		);
		const source = { eventType: getInteractionEventType(event) };
		if (typeable || pressType === "virtual") {
			select.popup.setOpen(next, details, source);
			return;
		}
		// Waits for focus to land on the trigger instead of preventing it (no `:focus-visible`).
		cancelPressFrame?.();
		cancelPressFrame = webScheduler.frame(() => {
			cancelPressFrame = null;
			select.popup.setOpen(next, details, source);
		});
	};
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		// A pointer press was handled on `mousedown`.
		if (pressType) {
			pressType = undefined;
			return;
		}
		const element = event.currentTarget;
		select.popup.setOpen(
			select.pressOpen({ press: "click", isAnchor: select.popup.anchorElement === element }),
			createChangeEventDetails(REASONS.triggerPress, event, element),
			{ eventType: getInteractionEventType(event) },
		);
	};
	const onkeydown = () => {
		pressType = undefined;
	};
	const press: Props = { onpointerdown, onmousedown: onpressdown, onclick, onkeydown };

	const onfocus: FocusEventHandler<HTMLElement> = (event) => {
		select.selection.link.focus();
		select.triggerFocused(event);
	};
	const onblur: FocusEventHandler<HTMLElement> = (event) => {
		// Focus moving into the popup isn't a blur of the select.
		if (
			!contains(select.popup.positionerElement as Element | null, event.relatedTarget as Element)
		) {
			select.triggerBlurred();
		}
	};
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => {
		if (select.popup.open) {
			return;
		}
		const doc = ownerDocument(event.currentTarget);
		// Native and added now: a fast tap's release can come before any later listener would.
		removeMouseUp?.();
		doc.addEventListener("mouseup", onDocumentMouseUp, { once: true });
		removeMouseUp = () => doc.removeEventListener("mouseup", onDocumentMouseUp);
	};

	// The trigger anchors the popup and is the element a form focuses for the select.
	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			(element) => select.setTriggerElement(element),
			() => select.triggerElement as HTMLElement | null,
		),
		attachFocusTarget(select.selection.link),
	);

	// A popup that closes stops waiting for the release of the press that opened it.
	$effect(() => {
		if (!select.popup.open) {
			removeMouseUp?.();
			removeMouseUp = null;
		}
	});
	// Pending frames and listeners never outlive the trigger.
	$effect(() => () => {
		cancelPressFrame?.();
		removeMouseUp?.();
	});

	// The shared behaviours, the press and the trigger's own handlers handle the same events
	// (`onkeydown`, `onmousedown`, `onclick`), so they are merged here, in this order.
	const own = $derived(
		mergePropsN([
			typeahead.props,
			listNavigation.props,
			dismiss.props,
			trigger.disabled ? undefined : press,
			openMethod.props,
			{ onfocus, onblur, onmousedown },
			attachments,
		]),
	);
	const popupId = $derived(
		select.popup.open
			? ((select.listElement as HTMLElement | null)?.id ??
					getPopupFocusElement(select.popup.positionerElement as HTMLElement | null)?.id ??
					undefined)
			: undefined,
	);
</script>

<Part
	tag="button"
	bind:ref
	state={trigger.state}
	attrs={selectTriggerStateMapping}
	{...own}
	id={trigger.id}
	role="combobox"
	aria-expanded={select.popup.open}
	aria-haspopup="listbox"
	aria-controls={popupId}
	aria-labelledby={select.labelledBy}
	aria-readonly={select.readOnly || undefined}
	aria-required={select.required || undefined}
	tabindex={trigger.disabled ? -1 : 0}
	user={rest}
	after={[button.after, validation, COMBOBOX]}
/>
