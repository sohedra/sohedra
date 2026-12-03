<!--
  @component
  A container for the preview card contents. Renders a `<div>` element.
-->
<script lang="ts">
	import { FOCUSABLE_POPUP_PROPS } from "../../foundation/focus/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping, usePopupElement } from "../../foundation/popup/index.js";
	import { PreviewCardPositionerContext, PreviewCardRootContext } from "./preview-card-context.js";
	import type { PreviewCardPopupProps } from "./preview-card-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: PreviewCardPopupProps = $props();

	// 2. Store and context
	const card = PreviewCardRootContext.get("PreviewCard.Popup");
	const positioner = PreviewCardPositionerContext.get("PreviewCard.Popup");

	// 3. Shared behaviours
	const popup = usePopupElement(card.popup, () => ({ id: undefined }));
</script>

<Part
	tag="div"
	bind:ref
	state={card.popupState(positioner)}
	attrs={popupTransitionStateMapping}
	{...popup.props}
	{...FOCUSABLE_POPUP_PROPS}
	style={popup.style}
	user={rest}
/>
