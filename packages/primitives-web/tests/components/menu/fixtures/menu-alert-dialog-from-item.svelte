<!--
  A "Playlist" menu whose "Delete" item opens an AlertDialog the app holds, after a "Before" button
  that keeps focus while a screen reader's cursor moves on. The demo has no dialog.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let dialogOpen = $state(false);
</script>

<button type="button">Before</button>
<Menu.Root>
	<Menu.Trigger>Playlist</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item onclick={() => (dialogOpen = true)}>Delete</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
<AlertDialog.Root bind:open={dialogOpen}>
	<AlertDialog.Portal>
		<!-- Positioned, as an app's dialog is, so it paints over the modal dialog's internal backdrop. -->
		<AlertDialog.Popup style="position: relative">
			<AlertDialog.Close>Cancel</AlertDialog.Close>
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
