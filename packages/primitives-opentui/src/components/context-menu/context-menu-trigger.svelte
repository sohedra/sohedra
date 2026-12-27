<!--
  @component
  An area that opens the menu on a right click. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { ContextMenuTriggerStore } from "@sohedra/primitives-core/context-menu";
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, type OpenTUITypes, usePlatform } from "../../foundation/kernel/index.js";
	import { MenuRootContext } from "../menu/menu-context.js";
	import { ContextMenuRootContext } from "./context-menu-context.js";
	import type { ContextMenuTriggerProps } from "./context-menu-types.js";

	/** The right mouse button, as OpenTUI counts them. */
	const RIGHT = 2;

	// 1. Props
	let { ref = $bindable(null), ...rest }: ContextMenuTriggerProps = $props();

	// 2. Store and context
	const contextMenu = ContextMenuRootContext.get("ContextMenu.Trigger");
	const menu = MenuRootContext.get("ContextMenu.Trigger");
	const { scheduler, tree } = usePlatform();
	const trigger = new ContextMenuTriggerStore<OpenTUITypes>({
		menu,
		contextMenu,
		scheduler,
		tree,
	});
	trigger.connect();

	// 4. Own wiring
	function onMouseDown(event: MouseEvent) {
		if (event.button !== RIGHT || menu.disabled) return;
		// A trigger around this one leaves the click to it.
		event.stopPropagation();
		menu.popup.setOpenMethod("mouse");
		const point = { x: event.x, y: event.y };
		const details = createChangeEventDetails<typeof REASONS.triggerPress, {}, OpenTUITypes>(
			REASONS.triggerPress,
			event,
		);
		trigger.rightClicked(point, details, { eventType: "click" });
	}
</script>

<Part bind:ref state={trigger.state} {onMouseDown} user={rest} />
