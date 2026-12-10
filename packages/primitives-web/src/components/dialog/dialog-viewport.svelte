<!--
  @component
  A positioning container for the dialog popup that can be made scrollable. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { dialogPopupStateMapping } from "./dialog-attributes.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogViewportProps } from "./dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DialogViewportProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Viewport");
	const portal = DialogPortalContext.get("Dialog.Viewport");

	// 4. Own wiring
	// While closing, the viewport lets pointer input through to the page.
	const style = $derived(dialog.popup.open ? undefined : "pointer-events: none");
</script>

{#if portal.mounted}
	<Part
		tag="div"
		bind:ref
		state={dialog.viewportState}
		attrs={dialogPopupStateMapping}
		role="presentation"
		hidden={!dialog.popup.mounted}
		{style}
		user={rest}
	/>
{/if}
