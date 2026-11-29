<!-- A trigger on handle A and a non-modal Root whose handle the button switches to B. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handleA, handleB }: { handleA: DialogHandle<number>; handleB: DialogHandle<number> } =
		$props();

	// svelte-ignore state_referenced_locally
	let handle = $state.raw(handleA);
</script>

<div>
	<Dialog.Trigger handle={handleA} id="a" payload={1}>A trigger</Dialog.Trigger>
	<button type="button" onclick={() => (handle = handleB)}>Switch root to B</button>
	<Dialog.Root {handle} modal={false} disablePointerDismissal>
		<Dialog.Portal>
			<Dialog.Popup>Dialog Content</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</div>
