<!--
  @component
  A button that opens the alert dialog. Renders a `<button>` element.
-->
<script lang="ts" generics="Payload = unknown">
	import DialogTrigger from "../dialog/dialog-trigger.svelte";
	import type { AlertDialogTriggerProps } from "./alert-dialog-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: AlertDialogTriggerProps<Payload> = $props();
</script>

<DialogTrigger bind:ref {...rest} />
