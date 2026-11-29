<!--
  @component
  Displays an element positioned against the tooltip anchor. Renders a `<div>` element.
-->
<script lang="ts">
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { TooltipPositionerContext, TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipArrowProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipArrowProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Arrow");
	const positioner = TooltipPositionerContext.get("Tooltip.Arrow");
</script>

<AnchoredArrow
	bind:ref
	state={tooltip.arrowState(positioner)}
	attrs={popupStateMapping}
	{positioner}
	user={rest}
/>
