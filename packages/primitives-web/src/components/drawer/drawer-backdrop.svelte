<!--
	@component
	An overlay displayed beneath the popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { attachRef, Part } from "../../foundation/kernel/index.js";
	import { popupTransitionStateMapping } from "../../foundation/popup/index.js";
	import { DrawerBackdropCssVariables, DrawerPopupCssVariables } from "./drawer-attributes.js";
	import { DrawerRootContext } from "./drawer-context.js";
	import type { DrawerBackdropProps } from "./drawer-types.js";

	// 1. Props
	let { forceRender = false, ref = $bindable(null), ...rest }: DrawerBackdropProps = $props();

	// 2. Store and context
	const drawer = DrawerRootContext.get("Drawer.Backdrop");
	const dialog = drawer.dialog;

	// 4. Own wiring
	// While closing, the backdrop lets pointer input through to the page. The swipe writes its
	// progress onto it every frame, from rest; a dismissing release's strength is the popup's.
	const style = $derived(
		`${dialog.popup.open ? "" : "pointer-events: none; "}user-select: none; ` +
			`-webkit-user-select: none; ${DrawerBackdropCssVariables.swipeProgress}: 0; ` +
			`${DrawerPopupCssVariables.swipeStrength}: ${drawer.popupSwipeStrength}`,
	);

	// The drawer's own backdrop: an outside press on it dismisses the drawer, and a swipe writes its
	// progress onto it.
	const attachBackdrop = attachRef<HTMLElement>(
		(element) => dialog.setBackdropElement(element),
		() => dialog.backdropElement as HTMLElement | null,
	);
</script>

{#if dialog.rendersBackdrop(forceRender)}
	<Part
		tag="div"
		bind:ref
		state={dialog.backdropState}
		attrs={popupTransitionStateMapping}
		role="presentation"
		hidden={!dialog.popup.mounted}
		{style}
		{@attach attachBackdrop}
		user={rest}
	/>
{/if}
