<!--
  MenuRoot.test.tsx's "opening a dialog from an item" `App`: a menu item opens a controlled
  dialog (bound `open`); `onDialogOpenChange` sees the dialog's changes.
-->
<script lang="ts">
	import type { DialogRootProps } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Menu } from "#lib/components/menu/index.js";

	let { onDialogOpenChange }: { onDialogOpenChange?: DialogRootProps["onOpenChange"] } = $props();

	let dialogOpen = $state(false);
</script>

<Menu.Root>
	<Menu.Trigger>Open menu</Menu.Trigger>
	<!-- `keepMounted` keeps the released item connected, like a real closing transition does: the
       browser only synthesizes the gesture's click on the common ancestor when the release
       target is still in the DOM. -->
	<Menu.Portal keepMounted>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item onclick={() => (dialogOpen = true)}>Open dialog</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
<Dialog.Root bind:open={dialogOpen} onOpenChange={onDialogOpenChange}>
	<Dialog.Portal>
		<Dialog.Backdrop style="position: fixed; inset: 0" />
		<Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
