<!--
  @component
  An overlay displayed beneath the popup. Renders a `<div>` element.
-->
<script lang="ts">
	import DialogBackdrop from "../dialog/dialog-backdrop.svelte";
	import type { AlertDialogBackdropProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogBackdropProps = $props();
</script>

<DialogBackdrop bind:ref {...rest} />
