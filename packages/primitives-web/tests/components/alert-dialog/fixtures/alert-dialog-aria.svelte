<!-- The `ARIA attributes` tree: an open alert dialog with a backdrop, a title and a description. -->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
</script>

<AlertDialog.Root open>
	<AlertDialog.Trigger />
	<AlertDialog.Portal>
		<AlertDialog.Backdrop />
		<AlertDialog.Popup>
			<AlertDialog.Title>title text</AlertDialog.Title>
			<AlertDialog.Description>description text</AlertDialog.Description>
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
