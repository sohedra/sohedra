<!--
  @component
  A button that closes the alert dialog. Renders a `<button>` element.
-->
<script lang="ts">
	import DialogClose from "../dialog/dialog-close.svelte";
	import type { AlertDialogCloseProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogCloseProps = $props();
</script>

<DialogClose bind:ref {...rest} />
