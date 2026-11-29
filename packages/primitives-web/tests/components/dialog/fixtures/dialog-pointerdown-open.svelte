<!--
  The `App` in "ignores a native click whose pointerdown opened the dialog": a button that
  opens a controlled dialog on pointerdown (D5: `bind:open` stands for `open` + `setOpen`).
-->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		onOpenChange,
	}: { onOpenChange: (open: boolean, details: DialogRootChangeEventDetails) => void } = $props();

	let open = $state(false);
</script>

<button type="button" onpointerdown={() => (open = true)}>Open</button>
<Dialog.Root bind:open {onOpenChange}>
	<Dialog.Portal>
		<Dialog.Backdrop data-testid="backdrop" style="position: fixed; inset: 0" />
		<Dialog.Popup data-testid="popup">Dialog</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
