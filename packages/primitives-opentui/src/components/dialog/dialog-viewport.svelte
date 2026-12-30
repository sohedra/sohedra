<!--
  @component
  A positioning container for the dialog popup, over the whole screen. Renders a `<box>` element.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { Part } from "../../foundation/kernel/index.js";
	import { DialogPortalContext, DialogRootContext } from "./dialog-context.js";
	import type { DialogViewportProps } from "./dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: DialogViewportProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Viewport");
	DialogPortalContext.get("Dialog.Viewport");

	// 4. Own wiring
	const terminal = useTerminal();
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: terminal.height,
	});
</script>

<Part bind:ref state={dialog.viewportState} user={rest} {after} hidden={!dialog.popup.mounted} />
