<!--
  @component
  A heading that labels the alert dialog. Renders an `<h2>` element.
-->
<script lang="ts">
	import DialogTitle from "../dialog/dialog-title.svelte";
	import type { AlertDialogTitleProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogTitleProps = $props();
</script>

<DialogTitle bind:ref {...rest} />
