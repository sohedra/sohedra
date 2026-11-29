<!--
  @component
  A positioning container for the alert dialog popup that can be made scrollable. Renders a `<div>`
  element.
-->
<script lang="ts">
	import DialogViewport from "../dialog/dialog-viewport.svelte";
	import type { AlertDialogViewportProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogViewportProps = $props();
</script>

<DialogViewport bind:ref {...rest} />
