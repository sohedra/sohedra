<!--
  @component
  An overlay displayed beneath the popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardBackdropProps } from "./preview-card-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PreviewCardBackdropProps = $props();

	// 2. Store and context
	const card = PreviewCardRootContext.get("PreviewCard.Backdrop");
</script>

<!-- The backdrop lets the pointer through, so leaving the popup closes a hover-opened card. -->
<PopupBackdrop
	bind:ref
	state={card.backdropState}
	attrs={popupTransitionStateMapping}
	mounted={card.popup.mounted}
	passPointer={true}
	user={rest}
/>
