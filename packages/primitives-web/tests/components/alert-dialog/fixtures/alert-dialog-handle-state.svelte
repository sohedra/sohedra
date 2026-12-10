<!-- The "enforces alert dialog state for handle-backed roots" tree. -->
<script lang="ts">
	import type { AlertDialogHandle } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	import AlertDialogState from "./alert-dialog-state.svelte";

	let { handle }: { handle: AlertDialogHandle } = $props();
</script>

<AlertDialog.Trigger {handle}>Open</AlertDialog.Trigger>
<AlertDialog.Root {handle}>
	<AlertDialogState data-testid="alert-dialog-state" />
	<AlertDialog.Portal>
		<AlertDialog.Popup>Content</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
