<!--
  @component
  A view that opens the popover on a tap. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxNode, LynxTouchEvent } from "@sohedra/lynx/elements";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { useTriggerRegistration } from "@sohedra/primitives-core/foundation/popup";
	import type { Snippet } from "svelte";

	import { keepLayout } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";

	// 1. Props
	const uid = $props.id();
	let { id = uid, children }: { id?: string; children: Snippet } = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Trigger");
	let element: LynxNode | null = $state.raw(null);

	// 3. Shared behaviours
	useTriggerRegistration(() => ({
		popup: popover.popup,
		id,
		element,
		data: { payload: undefined, disabled: false, openOnHover: false, closeDelay: 0 },
	}));

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		popover.pressTrigger(
			{ element: event.currentTarget, disabled: false },
			createChangeEventDetails(REASONS.triggerPress, event, event.currentTarget),
			{ eventType: "click" },
		);
	}
</script>

<view
	{id}
	{ontap}
	onlayoutchange={keepLayout}
	{@attach (node) => {
		element = node;
		return () => (element = null);
	}}
>
	{@render children()}
</view>
