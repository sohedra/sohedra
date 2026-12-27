<!--
  @component
  A box that opens the select's popup when pressed. Renders a `<box>` element.
-->
<script module lang="ts">
	// What the trigger forwards to its select: it carries no payload.
	const NO_PAYLOAD = { payload: undefined };
</script>

<script lang="ts">
	import type { KeyEvent } from "@opentui/core";
	import {
		createChangeEventDetails,
		makeEventPreventable,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { useTriggerRegistration } from "@sohedra/primitives-core/foundation/popup";
	import { SelectTriggerStore } from "@sohedra/primitives-core/select";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { typeaheadKeyDown } from "../../foundation/collection/index.js";
	import { attachFocusTarget, useFieldInput } from "../../foundation/form/index.js";
	import {
		attachmentProps,
		Part,
		type OpenTUITypes,
		usePlatform,
	} from "../../foundation/kernel/index.js";
	import { listTriggerKeyDown } from "../../foundation/list/index.js";
	import { SelectRootContext } from "./select-context.js";
	import { filterTriggerKeyDown } from "./select-filter.js";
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
	const trigger = new SelectTriggerStore<OpenTUITypes>(() => ({ id: idProp, disabled }), {
		select,
		defaultId: sohedraId(uid),
	});
	trigger.connect();

	// 3. Shared behaviours
	useTriggerRegistration<OpenTUITypes, typeof NO_PAYLOAD>(() => ({
		popup: select.popup,
		id: trigger.id,
		element: select.triggerElement,
		data: NO_PAYLOAD,
	}));
	const button = useButton(() => ({ disabled: trigger.disabled }));
	const { focus, events } = usePlatform();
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
			focus: focus.focus,
		},
	);

	// 4. Own wiring
	function onKeyDown(event: KeyEvent) {
		const element = select.triggerElement;
		if (trigger.disabled || !element) return;
		if (filterTriggerKeyDown(select, event)) {
			makeEventPreventable(event).preventSohedraHandler();
			return;
		}
		// Typing on a closed select chooses an item.
		if (typeaheadKeyDown(select, event)) {
			// A Space in the name presses nothing.
			makeEventPreventable(event).preventSohedraHandler();
			return;
		}
		listTriggerKeyDown(select, element, event);
	}
	function onPress(event: PressEvent) {
		const { popup, triggerElement } = select;
		const isAnchor = popup.anchorElement === triggerElement;
		const next = trigger.pressOpen({ press: "click", isAnchor });
		if (next === null || !triggerElement) return;
		const isKey = "name" in event;
		if (!popup.open) popup.setOpenMethod(isKey ? "keyboard" : "mouse");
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
	{onKeyDown}
	onFocus={() => {
		select.triggerFocused(events.none());
		select.listNavigation.triggerFocus(events.none());
	}}
	onMouseDown={() => select.listNavigation.triggerPointer(false)}
	{...attachments}
	id={trigger.id}
	{onPress}
	user={rest}
	after={button.after}
/>
