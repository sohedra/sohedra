<!--
  The dialog the server-render tests render on the server and hydrate in the browser: a trigger
  and a portalled backdrop and popup with a title and a description.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { defaultOpen = false }: { defaultOpen?: boolean } = $props();
</script>

<Dialog.Root {defaultOpen}>
	<Dialog.Trigger data-testid="trigger">Open</Dialog.Trigger>
	<Dialog.Portal data-testid="portal">
		<Dialog.Backdrop data-testid="backdrop" />
		<Dialog.Popup data-testid="popup">
			<Dialog.Title>Title</Dialog.Title>
			<Dialog.Description>Description</Dialog.Description>
			<Dialog.Close>Close</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
