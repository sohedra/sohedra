<!--
  @component
  A viewport for displaying content transitions. Renders a `<div>` element.
-->
<script lang="ts">
	import { AnchoredViewport, viewportStateMapping } from "../../foundation/position/index.js";
	import { PreviewCardPositionerContext, PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardViewportProps } from "./preview-card-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PreviewCardViewportProps = $props();

	// 2. Store and context
	const card = PreviewCardRootContext.get("PreviewCard.Viewport");
	const positioner = PreviewCardPositionerContext.get("PreviewCard.Viewport");
</script>

<AnchoredViewport
	bind:ref
	part="PreviewCard.Viewport"
	popup={card.popup}
	state={(viewport) => card.viewportState(viewport)}
	side={positioner.side}
	attrs={viewportStateMapping}
	user={rest}
/>
