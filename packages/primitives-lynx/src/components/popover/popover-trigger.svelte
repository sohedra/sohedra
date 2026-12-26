<!--
  @component
  A view that opens the popover when tapped. Renders a `<view>` element.
-->
<script lang="ts" generics="Payload = unknown">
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
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { keepLayout, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverTriggerProps } from "./popover-types.js";

	// 1. Props
	let {
		payload,
		disabled = false,
		id: idProp,
		ref = $bindable(null),
		...rest
	}: PopoverTriggerProps<Payload> = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Trigger");
	const trigger = new PopupTriggerStore<LynxTypes>(() => ({
		popup: popover.popup,
		id,
		disabled,
	}));
	let element: LynxElement | null = $state.raw(null);

	// 3. Shared behaviours
	useTriggerRegistration(() => ({
		popup: popover.popup,
		id,
		element,
		data: { payload, disabled, openOnHover: false, closeDelay: 0 },
	}));

	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	function ontap(event: PressEvent) {
		popover.pressTrigger(
			{ element: event.currentTarget, disabled },
			createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget),
			{ keyboardClick: event.type === "keydown", eventType: "click" },
		);
	}

	function attach(node: LynxElement) {
		element = node;
		return () => (element = null);
	}
</script>

<Part
	bind:ref
	state={trigger.state}
	{id}
	{ontap}
	onlayoutchange={keepLayout}
	{@attach attach}
	user={rest}
	after={button.after}
/>
