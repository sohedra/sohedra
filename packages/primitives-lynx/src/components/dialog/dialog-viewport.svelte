<!--
  @component
  A positioning container for the dialog popup, over the whole page. Renders a `<view>` element.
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
	DialogPortalContext.get("Dialog.Viewport");

	// 4. Own wiring
	const cover = "position: absolute; left: 0; top: 0; width: 100vw; height: 100vh";
	// Only an open modal one keeps the taps beside the popup from the page.
	const after = $derived({ "event-through": !dialog.popup.open || dialog.modal !== true });
</script>

<Part
	bind:ref
	state={dialog.viewportState}
	attrs={dialogPopupStateMapping}
	style={cover}
	user={rest}
	{after}
	hidden={!dialog.popup.mounted}
/>
