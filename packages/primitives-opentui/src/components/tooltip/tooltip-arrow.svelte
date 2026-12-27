<!--
  @component
  Displays an element positioned against the tooltip anchor. Renders a `<box>` element.
-->
<script lang="ts">
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { TooltipPositionerContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipArrowProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipArrowProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Arrow");
	const positioner = TooltipPositionerContext.get("Tooltip.Arrow");
</script>

<AnchoredArrow bind:ref state={tooltip.arrowState(positioner)} {positioner} user={rest} />
