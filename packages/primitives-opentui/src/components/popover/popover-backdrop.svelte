<!--
  @component
  An overlay displayed beneath the popover. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";

	import { PopupBackdrop } from "../../foundation/popup/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverBackdropProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverBackdropProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Backdrop");

	// 4. Own wiring
	// A press on it closes the popover alone: a popup around it doesn't take it as outside itself.
	const own = {
		onMouseDown: (event: MouseEvent) =>
			popover.popup.dismiss.claimPress(event, popover.popup.positionerElement),
	};
</script>

<PopupBackdrop
	bind:ref
	{own}
	state={popover.backdropState}
	mounted={popover.popup.mounted && !popover.backdropPassesPointer}
	user={rest}
/>
