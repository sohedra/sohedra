<!--
  @component
  A box that opens the popover when pressed. Renders a `<box>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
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
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { useButton, type ButtonPressDetails } from "../../foundation/button/index.js";
	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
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

	const button = useButton(() => ({ disabled, onPress: press }));

	// 4. Own wiring
	function press(event: KeyEvent | MouseEvent, { keyboard }: ButtonPressDetails) {
		// Boundary: a handler runs on the attached box.
		const target = element!;
		popover.pressTrigger(
			{ element: target, disabled },
			createChangeEventDetails(REASONS.triggerPress, event, target),
			{ keyboardClick: keyboard, eventType: "click" },
		);
	}
</script>

<box
	{...rest}
	{...button.props}
	{id}
	{@attach (node: OpenTUIElement) => {
		element = node;
		return () => (element = null);
	}}>{@render children?.({ state: trigger.state })}</box
>
