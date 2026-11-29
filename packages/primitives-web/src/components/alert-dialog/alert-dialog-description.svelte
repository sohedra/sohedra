<!--
  @component
  A paragraph with additional information about the alert dialog. Renders a `<p>` element.
-->
<script lang="ts">
	import DialogDescription from "../dialog/dialog-description.svelte";
	import type { AlertDialogDescriptionProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogDescriptionProps = $props();
</script>

<DialogDescription bind:ref {...rest} />
