<!--
  @component
  A viewport for the popover's content, which knows from which trigger the popup came. Renders a
  `<box>` element.
-->
<script lang="ts">
	import { AnchoredViewport } from "../../foundation/position/index.js";
	import { PopoverRootContext } from "./popover-context.js";
	import type { PopoverViewportProps } from "./popover-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PopoverViewportProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Viewport");
</script>

<AnchoredViewport bind:ref popup={popover.popup} state={(viewport) => viewport} user={rest} />
