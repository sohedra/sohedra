<!--
  The alert dialog the server-render tests render on the server and hydrate in the browser: a
  trigger and a portalled popup with a backdrop, a title and a description.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let { defaultOpen = false }: { defaultOpen?: boolean } = $props();
</script>

<AlertDialog.Root {defaultOpen}>
	<AlertDialog.Trigger data-testid="trigger">Delete</AlertDialog.Trigger>
	<AlertDialog.Portal data-testid="portal">
		<AlertDialog.Backdrop data-testid="backdrop" />
		<AlertDialog.Popup data-testid="popup">
			<AlertDialog.Title>Title</AlertDialog.Title>
			<AlertDialog.Description>Description</AlertDialog.Description>
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
