<!--
  The Dialog.Viewport trees: a non-modal dialog (`open` bindable) with a trigger "Open" and
  a Viewport around its popup; `keepMounted` keeps the Portal mounted.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { open = $bindable(), keepMounted = false }: { open?: boolean; keepMounted?: boolean } =
		$props();
</script>

<Dialog.Root bind:open modal={false}>
	<Dialog.Trigger>Open</Dialog.Trigger>
	<Dialog.Portal {keepMounted}>
		<Dialog.Viewport data-testid="viewport">
			<Dialog.Popup data-testid="popup">Content</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
</Dialog.Root>
