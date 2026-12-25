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
	import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { keepLayout, type LynxTypes } from "../../foundation/kernel/index.js";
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

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		popover.pressTrigger(
			{ element: event.currentTarget, disabled },
			createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget),
			{ eventType: "click" },
		);
	}
</script>

<view
	{...rest}
	{id}
	{ontap}
	onlayoutchange={keepLayout}
	{@attach (node) => {
		element = node;
		return () => (element = null);
	}}>{@render children?.({ state: trigger.state })}</view
>
