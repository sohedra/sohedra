<!-- The `renders a viewport` tree: an open alert dialog whose popup sits in a Viewport. -->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
</script>

<AlertDialog.Root open>
	<AlertDialog.Portal>
		<AlertDialog.Viewport data-testid="viewport">
			<AlertDialog.Popup>Dialog</AlertDialog.Popup>
		</AlertDialog.Viewport>
	</AlertDialog.Portal>
</AlertDialog.Root>
