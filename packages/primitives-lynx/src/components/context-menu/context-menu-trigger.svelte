<!--
  @component
  An area that opens the menu on a long press, or on a desktop's right click. Renders a `<view>` element.
-->
<script module lang="ts">
	/** The touches a trigger took, so that one around it leaves them alone. */
	const taken = new WeakSet<object>();
</script>

<script lang="ts">
	import { ContextMenuTriggerStore } from "@sohedra/primitives-core/context-menu";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { lynxPlatform, Part, type LynxTypes, sameEvent } from "../../foundation/kernel/index.js";
	import { pressedPopupTriggerStateMapping } from "../../foundation/popup/index.js";
	import { MenuRootContext } from "../menu/menu-context.js";
	import { ContextMenuRootContext } from "./context-menu-context.js";
	import { useRightClick } from "./context-menu-mouse.svelte.js";
	import type { ContextMenuTriggerProps } from "./context-menu-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ContextMenuTriggerProps = $props();

	// 2. Store and context
	const contextMenu = ContextMenuRootContext.get("ContextMenu.Trigger");
	const menu = MenuRootContext.get("ContextMenu.Trigger");
	const { scheduler, tree } = lynxPlatform;
	const trigger = new ContextMenuTriggerStore<LynxTypes>({ menu, contextMenu, scheduler, tree });
	trigger.connect();

	// 3. Shared behaviours
	const rightClick = useRightClick(trigger, menu);

	// 4. Own wiring
	/** Where the first finger is on the page. */
	const pointOf = ({ touches: [touch] }: LynxTouchEvent) => ({
		x: touch?.pageX ?? 0,
		y: touch?.pageY ?? 0,
	});

	function ontouchstart(event: LynxTouchEvent) {
		// A trigger around this one leaves the finger to it.
		const touch = sameEvent(event);
		if (taken.has(touch)) return;
		if (event.touches.length === 1 && !menu.disabled) {
			taken.add(touch);
		}
		trigger.touchStarted(pointOf(event), event.touches.length, (point) => {
			menu.popup.setOpenMethod("touch");
			const details = createChangeEventDetails<typeof REASONS.triggerPress, {}, LynxTypes>(
				REASONS.triggerPress,
				event,
			);
			trigger.open(point, true, details, { eventType: "click" });
		});
	}
	function ontouchmove(event: LynxTouchEvent) {
		trigger.longPress.move(pointOf(event), event.touches.length);
	}
	// Lynx sends no tap after a long press that something hears: lifting the finger would close the
	// menu.
	const onlongpress = () => {};
</script>

<Part
	bind:ref
	state={trigger.state}
	attrs={pressedPopupTriggerStateMapping}
	{ontouchstart}
	{ontouchmove}
	ontouchend={() => trigger.longPress.cancel()}
	ontouchcancel={() => trigger.longPress.cancel()}
	{onlongpress}
	{...rightClick}
	user={rest}
/>
