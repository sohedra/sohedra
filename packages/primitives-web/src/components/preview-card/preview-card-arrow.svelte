<!--
  @component
  Displays an element positioned against the preview card anchor. Renders a `<div>` element.
-->
<script lang="ts">
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredArrow } from "../../foundation/position/index.js";
	import { PreviewCardPositionerContext, PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardArrowProps } from "./preview-card-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PreviewCardArrowProps = $props();

	// 2. Store and context
	// The Arrow belongs in a PreviewCard.Root: outside one this throws first.
	PreviewCardRootContext.get("PreviewCard.Arrow");
	const positioner = PreviewCardPositionerContext.get("PreviewCard.Arrow");
</script>

<AnchoredArrow
	bind:ref
	state={positioner.arrowState}
	attrs={popupStateMapping}
	{positioner}
	user={rest}
/>
