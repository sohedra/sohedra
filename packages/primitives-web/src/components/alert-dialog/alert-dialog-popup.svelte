<!--
  @component
  A container for the alert dialog contents. Renders a `<div>` element.
-->
<script lang="ts">
	import DialogPopup from "../dialog/dialog-popup.svelte";
	import type { AlertDialogPopupProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogPopupProps = $props();
</script>

<DialogPopup bind:ref {...rest} />
