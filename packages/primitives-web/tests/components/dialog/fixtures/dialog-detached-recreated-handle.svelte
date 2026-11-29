<!-- A detached trigger and an open, non-modal Root on the `handle` prop. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle }: { handle: DialogHandle } = $props();
</script>

<Dialog.Trigger id="trigger" {handle}>Trigger</Dialog.Trigger>
<Dialog.Root {handle} open triggerId="trigger" modal={false}>
	<Dialog.Portal>
		<Dialog.Popup data-testid="popup">Dialog Content</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
