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
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { useTriggerRegistration } from "@sohedra/primitives-core/foundation/popup";
	import { SelectTriggerStore } from "@sohedra/primitives-core/select";
	import type { FocusEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { useTypeahead } from "../../foundation/collection/index.js";
	import { useDismissTrigger } from "../../foundation/dismiss/index.js";
	import { getPopupFocusElement, useOpenMethod } from "../../foundation/focus/index.js";
	import { attachFocusTarget, fieldValidationProps } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		attachRef,
		contains,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useListNavigationTrigger, useListTriggerPress } from "../../foundation/list/index.js";
	import { selectTriggerStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import { useSelectFilterTrigger } from "./select-filter.svelte.js";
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
	const listPress = useListTriggerPress({
		popup: select.popup,
		get triggerElement() {
			return select.triggerElement;
		},
		pressOpen: (press) => trigger.pressOpen(press),
		releasePress: trigger.releasePress,
	});
	const validation = fieldValidationProps(select.field, select.labelable, trigger);
	// A filterable select's popup is a dialog holding the input, which takes the trigger's keys.
	const filterTrigger = select.filter && useSelectFilterTrigger(select, select.filter);

	// 4. Own wiring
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
	// The trigger anchors the popup and is the element a form focuses for the select.
	const attachments = attachmentProps(
		attachRef<HTMLElement>(
			(element) => select.setTriggerElement(element),
			() => select.triggerElement as HTMLElement | null,
		),
		attachFocusTarget(select.selection.link),
	);

	// The shared behaviours, the press and the trigger's own handlers handle the same events
	// (`onkeydown`, `onmousedown`, `onclick`), so they are merged here, in this order.
	const own = $derived(
		mergePropsN([
			typeahead.props,
			listNavigation.props,
			dismiss.props,
			trigger.disabled ? undefined : listPress.press,
			openMethod.props,
			{ onfocus, onblur },
			listPress.release,
			attachments,
			filterTrigger?.props,
		]),
	);
	const popupFocusId = () =>
		getPopupFocusElement(select.popup.positionerElement as HTMLElement | null)?.id ?? undefined;
	const popupId = $derived.by(() => {
		if (!select.popup.open) {
			return undefined;
		}
		return select.filter
			? popupFocusId()
			: ((select.listElement as HTMLElement | null)?.id ?? popupFocusId());
	});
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
	aria-haspopup={select.filter ? "dialog" : "listbox"}
	aria-controls={popupId}
	aria-labelledby={select.labelledBy}
	aria-readonly={select.readOnly || undefined}
	aria-required={select.required || undefined}
	tabindex={trigger.disabled ? -1 : 0}
	user={rest}
	after={[button.after, validation, COMBOBOX]}
/>
