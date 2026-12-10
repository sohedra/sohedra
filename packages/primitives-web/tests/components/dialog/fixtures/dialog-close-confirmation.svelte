<!--
  The "returns focus into the dialog when a close confirmation opened by an outside press
  closes" App: closing a dialog with text asks for confirmation in an alert dialog.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let open = $state(false);
	let confirmationOpen = $state(false);
	let value = $state("");

	function onOpenChange(nextOpen: boolean, details: DialogRootChangeEventDetails) {
		if (!nextOpen && value) {
			details.cancel();
			confirmationOpen = true;
		}
	}
</script>

<Dialog.Root bind:open {onOpenChange}>
	<Dialog.Trigger data-testid="trigger">Tweet</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop data-testid="backdrop" style="position: fixed; inset: 0" />
		<Dialog.Popup>
			<textarea data-testid="textarea" bind:value></textarea>
		</Dialog.Popup>
	</Dialog.Portal>
	<AlertDialog.Root bind:open={confirmationOpen}>
		<AlertDialog.Portal>
			<AlertDialog.Popup>
				<AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Portal>
	</AlertDialog.Root>
</Dialog.Root>
