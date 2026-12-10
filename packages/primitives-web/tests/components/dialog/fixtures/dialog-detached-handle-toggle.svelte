<!-- A detached trigger and a non-modal Root whose `handle` prop the button toggles on and off. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle }: { handle: DialogHandle } = $props();

	let attached = $state(false);
</script>

<Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
<button type="button" onclick={() => (attached = !attached)}>Toggle handle</button>
<Dialog.Root handle={attached ? handle : undefined} modal={false} disablePointerDismissal>
	<Dialog.Portal>
		<Dialog.Popup>Dialog Content</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
