<!--
  @component
  An overlay displayed beneath the popup. Renders a `<box>` element.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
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
	const terminal = useTerminal();
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: terminal.height,
	});
</script>

{#if dialog.rendersBackdrop(forceRender)}
	<Part
		bind:ref
		state={dialog.backdropState}
		{...attachment}
		user={rest}
		{after}
		hidden={!dialog.popup.mounted}
	/>
{/if}
