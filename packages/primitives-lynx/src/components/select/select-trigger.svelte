<!--
  @component
  A view that opens the select's popup when pressed. Renders a `<view>` element.
-->
<script module lang="ts">
	// What the trigger forwards to its select: it carries no payload.
	const NO_PAYLOAD = { payload: undefined };
</script>

<script lang="ts">
	import { isTypingKey } from "@sohedra/primitives-core/foundation/filter";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { useTriggerRegistration } from "@sohedra/primitives-core/foundation/popup";
	import { SelectTriggerStore } from "@sohedra/primitives-core/select";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		isPhone,
		keepLayout,
		keyFactsOf,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import {
		isTriggerPress,
		listTriggerKeyDown,
		useListTriggerPress,
	} from "../../foundation/list/index.js";
	import { selectTriggerStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import { selectFilterAction } from "./select-filter.js";
	import { closeOnEscape } from "./select-keys.js";
	import type { SelectTriggerProps } from "./select-types.js";

	// 1. Props
	let {
		id: idProp,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: SelectTriggerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Trigger");
	const trigger = new SelectTriggerStore<LynxTypes>(() => ({ id: idProp, disabled }), {
		select,
		defaultId: sohedraId(uid),
	});
	trigger.connect();

	// 3. Shared behaviours
	useTriggerRegistration<LynxTypes, typeof NO_PAYLOAD>(() => ({
		popup: select.popup,
		id: trigger.id,
		element: select.triggerElement,
		data: NO_PAYLOAD,
	}));
	const button = useButton(() => ({ disabled: trigger.disabled }));
	const press = useListTriggerPress({
		popup: select.popup,
		get triggerElement() {
			return select.triggerElement;
		},
		pressOpen: (press) => trigger.pressOpen(press),
		releasePress: trigger.releasePress,
	});
	const { selection } = select;
	const attachInput = useFieldInput(
		{
			field: select.field,
			link: selection.link,
			labelable: select.labelable,
			get disabled() {
				return trigger.disabled;
			},
			reset: selection.reset,
		},
		{
			// The user can't change a read-only select.
			missing: () => select.required && !select.readOnly && !selection.hasSelectedValue,
			focus: (element) => isPhone() || lynxPlatform.focus.focus(element),
		},
	);

	// 4. Own wiring
	/** Hands a key to the input of an open filterable select. Returns whether it is one the input takes. */
	function relayToInput(event: LynxKeyEvent): boolean {
		const { filter, popup } = select;
		if (!popup.open || !filter?.inputElement) return false;
		const facts = keyFactsOf(event);
		const isArrow = event.key === "ArrowUp" || event.key === "ArrowDown";
		if (!isArrow && !isTypingKey(facts)) return false;
		lynxPlatform.focus.focus(filter.inputElement);
		// The focus comes too late for a letter to reach the input by itself.
		if (isArrow) {
			selectFilterAction(select, filter.keyAction(facts, false), event);
		} else {
			filter.edit(filter.query.shown + event.key, event);
		}
		return true;
	}
	function onkeydown(event: LynxKeyEvent) {
		const element = select.triggerElement;
		if (trigger.disabled || !element) return;
		if (select.popup.open) {
			closeOnEscape(event);
		}
		if (relayToInput(event)) return;
		// Typing chooses an item. A Space in the name presses nothing.
		if (typeaheadKeyDown(select, event)) {
			makeEventPreventable(event).preventSohedraHandler();
		}
		listTriggerKeyDown(select, element, event);
	}
	function onfocus() {
		const event = lynxPlatform.events.none();
		// Mounts the items, which typing on a closed select finds.
		select.triggerFocused(event);
		select.listNavigation.triggerFocus(event);
	}
	function ontap(event: PressEvent) {
		// A mouse opened or closed it as its button went down.
		if (event.type !== "keydown" && isTriggerPress(select.popup)) return;
		const { popup, triggerElement } = select;
		const isAnchor = popup.anchorElement === triggerElement;
		const next = trigger.pressOpen({ press: "click", isAnchor });
		if (next === null || !triggerElement) return;
		const isKey = event.type === "keydown";
		if (!popup.open) popup.setOpenMethod(isKey ? "keyboard" : isPhone() ? "touch" : "mouse");
		popup.setOpen(next, createChangeEventDetails(REASONS.triggerPress, event, triggerElement), {
			eventType: "click",
			keyboardClick: isKey,
		});
	}
	// The trigger anchors the popup and is the element a form focuses for the select.
	const attachments = attachmentProps(
		(element) => {
			select.setTriggerElement(element);
			return () => select.setTriggerElement(null);
		},
		attachInput,
		attachFocusTarget(selection.link),
	);
</script>

<Part
	bind:ref
	state={trigger.state}
	attrs={selectTriggerStateMapping}
	{...isPhone() ? {} : { onkeydown, onfocus }}
	{...press}
	onlayoutchange={keepLayout}
	{...attachments}
	id={trigger.id}
	{ontap}
	user={rest}
	after={button.after}
/>
