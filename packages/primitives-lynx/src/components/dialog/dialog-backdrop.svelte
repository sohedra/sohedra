<!--
  @component
  An overlay displayed beneath the popup. Renders a `<view>` element.
-->
<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { coverSize } from "../../foundation/portal/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogBackdropProps } from "./dialog-types.js";

	// 1. Props
	let { forceRender = false, ref = $bindable(null), ...rest }: DialogBackdropProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Backdrop");

	// 4. Own wiring
	/** A press on the dialog's own backdrop closes it. */
	const attachment = attachmentProps((element) => {
		dialog.setBackdropElement(element);
		return () => dialog.setBackdropElement(null);
	});
	// It covers the screen from the layer's origin.
	const cover = `position: absolute; left: 0; top: 0; ${coverSize()}`;
	// Not let through, unlike its layer's view: a tap outside the popup lands here.
	const after = { "event-through": false };
</script>

{#if dialog.rendersBackdrop(forceRender)}
	<Part
		bind:ref
		state={dialog.backdropState}
		attrs={popupTransitionStateMapping}
		style={cover}
		{...attachment}
		user={rest}
		{after}
		hidden={!dialog.popup.mounted}
	/>
{/if}
