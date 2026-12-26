<!--
  @component
  A container for the popover contents. Renders a `<box>` element.
-->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Part } from "../../foundation/kernel/index.js";
	import {
		PopoverPopupContext,
		PopoverPositionerContext,
		PopoverRootContext,
	} from "./popover-context.js";
	import type { PopoverPopupProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverPopupProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Popup");
	const popup = popover.popup;
	const positioner = PopoverPositionerContext.get("Popover.Popup");
	PopoverPopupContext.set(popover);

	// 4. Own wiring
	function attach(node: OpenTUIElement) {
		popup.setPopupElement(node);
		return () => popup.setPopupElement(null);
	}
</script>

<Part bind:ref state={positioner.popupState} {@attach attach} user={rest} />
