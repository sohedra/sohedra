<!--
  @component
  A viewport for displaying content transitions. Renders a `<div>` element.
-->
<script lang="ts">
	import { AnchoredViewport, viewportStateMapping } from "../../foundation/position/index.js";
	import { TooltipPositionerContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipViewportProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipViewportProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Viewport");
	const positioner = TooltipPositionerContext.get("Tooltip.Viewport");
</script>

<AnchoredViewport
	bind:ref
	part="Tooltip.Viewport"
	popup={tooltip.popup}
	state={(viewport) => tooltip.viewportState(viewport)}
	side={positioner.side}
	attrs={viewportStateMapping}
	user={rest}
/>
