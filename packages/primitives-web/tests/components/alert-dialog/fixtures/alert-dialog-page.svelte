<!-- An alert dialog as a page renders it, for the axe checks. -->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
</script>

<main>
	<h1>Files</h1>
	<AlertDialog.Root>
		<AlertDialog.Trigger>Delete file</AlertDialog.Trigger>
		<AlertDialog.Portal>
			<AlertDialog.Backdrop />
			<AlertDialog.Popup>
				<AlertDialog.Title>Delete the file?</AlertDialog.Title>
				<AlertDialog.Description>This can't be undone.</AlertDialog.Description>
				<AlertDialog.Close>Cancel</AlertDialog.Close>
				<AlertDialog.Close>Delete</AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Portal>
	</AlertDialog.Root>
</main>
