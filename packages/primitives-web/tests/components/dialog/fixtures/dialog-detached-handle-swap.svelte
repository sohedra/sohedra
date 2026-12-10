<!-- A trigger and a non-modal Root that share a handle the buttons switch between A and B. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handleA, handleB }: { handleA: DialogHandle; handleB: DialogHandle } = $props();

	// svelte-ignore state_referenced_locally
	let handle = $state.raw(handleA);
</script>

<Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
<button type="button" onclick={() => (handle = handleA)}>Use handle A</button>
<button type="button" onclick={() => (handle = handleB)}>Use handle B</button>
<Dialog.Root {handle} modal={false} disablePointerDismissal>
	<Dialog.Portal>
		<Dialog.Popup>Dialog Content</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
