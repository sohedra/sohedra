<!-- A detached trigger with a payload and a Root whose popup shows the payload. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle }: { handle: DialogHandle<string> } = $props();
</script>

<div>
	<Dialog.Trigger {handle} id="trigger" payload="from trigger">Trigger</Dialog.Trigger>
	<Dialog.Root {handle}>
		{#snippet children({ payload }: { payload: string | undefined })}
			<Dialog.Portal>
				<Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
			</Dialog.Portal>
		{/snippet}
	</Dialog.Root>
</div>
