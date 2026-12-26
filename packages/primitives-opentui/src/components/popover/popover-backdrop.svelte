<!--
  @component
  An overlay displayed beneath the popover, over the whole screen. Renders a `<box>` element.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { Part } from "../../foundation/kernel/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverBackdropProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverBackdropProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Backdrop");

	// 4. Own wiring
	const terminal = useTerminal();
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: terminal.height,
	});
</script>

<Part bind:ref state={popover.backdropState} user={rest} {after} hidden={!popover.popup.mounted} />
