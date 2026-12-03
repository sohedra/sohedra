<!--
  @component
  An overlay displayed beneath the popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { attachmentProps, attachRef, type Props } from "../../foundation/kernel/index.js";
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogBackdropProps } from "./dialog-types.js";

	// 1. Props
	let { forceRender = false, ref = $bindable(null), ...rest }: DialogBackdropProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Backdrop");

	// 4. Own wiring
	// The dialog's own backdrop: an outside press on it dismisses the dialog.
	const own: Props = attachmentProps(
		attachRef<HTMLElement>(
			(element) => dialog.setBackdropElement(element),
			() => dialog.backdropElement as HTMLElement | null,
		),
	);
</script>

{#if dialog.rendersBackdrop(forceRender)}
	<PopupBackdrop
		bind:ref
		state={dialog.backdropState}
		attrs={popupTransitionStateMapping}
		mounted={dialog.popup.mounted}
		passPointer={false}
		{own}
		user={rest}
	/>
{/if}
