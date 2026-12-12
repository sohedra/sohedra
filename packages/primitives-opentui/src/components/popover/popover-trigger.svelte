<!--
  @component
  A box that opens the popover when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import type { OpenTUIElement } from "@sohedra/opentui/elements";
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import {
		PopupTriggerStore,
		useTriggerRegistration,
	} from "@sohedra/primitives-core/foundation/popup";
	import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverTriggerProps } from "./popover-types.js";

	// 1. Props
	let {
		payload,
		disabled = false,
		id: idProp,
		children,
		...rest
	}: PopoverTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Trigger");
	const trigger = new PopupTriggerStore<OpenTUITypes>(() => ({
		popup: popover.popup,
		id,
		disabled,
	}));
	let element: OpenTUIElement | null = $state.raw(null);

	// 3. Shared behaviours
	useTriggerRegistration(() => ({
		popup: popover.popup,
		id,
		element,
		data: { payload, disabled, openOnHover: false, closeDelay: 0 },
	}));

	// 4. Own wiring
	function press(event: KeyEvent | MouseEvent, keyboardClick: boolean) {
		// Boundary: a handler runs on the attached box.
		const target = element!;
		popover.pressTrigger(
			{ element: target, disabled },
			createChangeEventDetails(REASONS.triggerPress, event, target),
			{ keyboardClick, eventType: "click" },
		);
	}

	function onKeyDown(key: KeyEvent) {
		const pressKey = readPressKey(key);
		if (!pressKey || !pressesOnKey(pressKey, "whole", { native: false, composite: false })) return;
		key.preventDefault();
		press(key, true);
	}

	// A press counts as a click only if it ends on the trigger it began on; leaving it ends it.
	let pressed = false;

	function onMouseDown(event: MouseEvent) {
		pressed = event.button === 0;
	}

	function onMouseUp(event: MouseEvent) {
		if (pressed && event.button === 0) press(event, false);
		pressed = false;
	}

	function onMouseOut() {
		pressed = false;
	}
</script>

<box
	{...rest}
	{id}
	focusable={!disabled}
	{onKeyDown}
	{onMouseDown}
	{onMouseUp}
	{onMouseOut}
	{@attach (node: OpenTUIElement) => {
		element = node;
		return () => (element = null);
	}}>{@render children?.({ state: trigger.state })}</box
>
