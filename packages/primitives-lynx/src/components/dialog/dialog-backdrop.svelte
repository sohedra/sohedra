<!--
  @component
  An overlay displayed beneath the popup. Renders a `<view>` element.
-->
<script lang="ts">
	import { attachmentProps } from "../../foundation/kernel/index.js";
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogBackdropProps } from "./dialog-types.js";

	// 1. Props
	let { forceRender = false, ref = $bindable(null), ...rest }: DialogBackdropProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Backdrop");

	// 4. Own wiring
	/** A press on the dialog's own backdrop closes it. */
	const own = attachmentProps((element) => {
		dialog.setBackdropElement(element);
		return () => dialog.setBackdropElement(null);
	});
</script>

{#if dialog.rendersBackdrop(forceRender)}
	<PopupBackdrop
		bind:ref
		state={dialog.backdropState}
		attrs={popupTransitionStateMapping}
		mounted={dialog.popup.mounted}
		{own}
		user={rest}
	/>
{/if}
