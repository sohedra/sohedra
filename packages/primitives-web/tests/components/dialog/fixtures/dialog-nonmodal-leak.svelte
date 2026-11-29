<!--
  The "does not leak a non-modal popup field into an unrelated dialog return focus" App: a
  non-modal dialog held open, a surface that opens an unrelated alert dialog.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let confirmationOpen = $state(false);
</script>

<!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
<div
	data-testid="surface"
	onclick={() => (confirmationOpen = true)}
	style="width: 100px; height: 100px"
>
	surface
</div>

<!-- Held open: a binding that ignores writes (a controlled `open` without `onOpenChange`). -->
<Dialog.Root bind:open={() => true, () => {}} modal={false}>
	<Dialog.Portal>
		<Dialog.Popup>
			<textarea data-testid="nonmodal-field"></textarea>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>

<AlertDialog.Root bind:open={confirmationOpen}>
	<AlertDialog.Portal>
		<AlertDialog.Popup>
			<AlertDialog.Close data-testid="go-back">Go back</AlertDialog.Close>
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
