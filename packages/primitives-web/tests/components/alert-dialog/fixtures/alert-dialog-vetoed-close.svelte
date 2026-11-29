<!--
  The "controlled close is vetoed" tree: a handle-backed Root whose parent only accepts opening.
  An `open={open}` with an `onOpenChange` that sets only `true` is a function binding
  whose setter declines `false` (D5).
-->
<script lang="ts">
	import type { AlertDialogHandle } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let { handle }: { handle: AlertDialogHandle } = $props();

	let open = $state(false);
</script>

<AlertDialog.Root
	{handle}
	bind:open={
		() => open,
		(next) => {
			if (next) {
				open = true;
			}
		}
	}
>
	<AlertDialog.Trigger>Open</AlertDialog.Trigger>
	<AlertDialog.Portal>
		<AlertDialog.Popup>
			<AlertDialog.Title>Confirm</AlertDialog.Title>
			<AlertDialog.Close>Cancel</AlertDialog.Close>
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
