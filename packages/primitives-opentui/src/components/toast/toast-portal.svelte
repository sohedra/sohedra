<!--
  @component
  Draws the viewport in a layer above the app. Renders a `<box>` element.
-->
<script lang="ts">
	import { useTerminal } from "@sohedra/svelte-opentui";

	import { Part } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { ToastPortalContext, ToastProviderContext } from "./toast-context.js";
	import type { ToastPortalProps, ToastPortalState } from "./toast-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ToastPortalProps = $props();

	// 2. Store and context
	const provider = ToastProviderContext.get("Toast.Portal");
	ToastPortalContext.set(true);

	// 4. Own wiring
	const state: ToastPortalState = {};
	const terminal = useTerminal();
	// The width of the screen, so that a toast can lie at its right; no height, which would take the
	// app's presses.
	const after = $derived({
		position: "absolute",
		left: 0,
		top: 0,
		width: terminal.width,
		height: 0,
	});
</script>

<PortalPopup>
	<Part bind:ref {state} user={rest} {after} hidden={provider.isEmpty} />
</PortalPopup>
