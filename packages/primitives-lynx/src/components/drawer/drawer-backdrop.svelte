<!--
  @component
  An overlay displayed beneath the popup. Renders a `<view>` element.
-->
<script lang="ts">
	import { attachmentProps } from "../../foundation/kernel/index.js";
	import { PopupBackdrop, popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { DrawerRootContext, DrawerSwipeContext } from "./drawer-context.js";
	import type { DrawerBackdropProps } from "./drawer-types.js";

	// 1. Props
	let { forceRender = false, ref = $bindable(null), ...rest }: DrawerBackdropProps = $props();

	// 2. Store and context
	const { dialog } = DrawerRootContext.get("Drawer.Backdrop");
	const swipe = DrawerSwipeContext.get("Drawer.Backdrop");

	// 4. Own wiring
	// A press on the drawer's own backdrop closes it.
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
		variables={swipe.backdropStyle}
		user={rest}
	/>
{/if}
