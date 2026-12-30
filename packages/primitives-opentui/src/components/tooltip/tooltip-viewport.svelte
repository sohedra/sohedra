<!--
  @component
  A viewport for the tooltip's content, which knows from which trigger the popup came. Renders a
  `<box>` element.
-->
<script lang="ts">
	import { AnchoredViewport } from "../../foundation/position/index.js";
	import { TooltipRootContext } from "./tooltip-context.js";
	import type { TooltipViewportProps } from "./tooltip-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: TooltipViewportProps = $props();

	// 2. Store and context
	const tooltip = TooltipRootContext.get("Tooltip.Viewport");
</script>

<AnchoredViewport
	bind:ref
	popup={tooltip.popup}
	state={(viewport) => tooltip.viewportState(viewport)}
	user={rest}
/>
