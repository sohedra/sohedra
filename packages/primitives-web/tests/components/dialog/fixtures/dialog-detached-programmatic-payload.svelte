<!--
  An optional detached trigger with a payload and a Root whose popup shows the payload. With
  `declineClose`, the Root is controlled (`bind:open`) and refuses close requests.
-->
<script lang="ts">
	import type {
		DialogHandle,
		DialogRootChangeEventDetails,
	} from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		handle,
		showTrigger = true,
		declineClose = false,
	}: { handle: DialogHandle<string>; showTrigger?: boolean; declineClose?: boolean } = $props();

	let open = $state(false);

	function onOpenChange(nextOpen: boolean, details: DialogRootChangeEventDetails) {
		// Accept opens, but keep the dialog open on close requests.
		if (declineClose && !nextOpen) {
			details.cancel();
		}
	}
</script>

<div>
	{#if showTrigger}
		<Dialog.Trigger {handle} id="trigger" payload="from trigger">Trigger</Dialog.Trigger>
	{/if}
	{#snippet content({ payload }: { payload: string | undefined })}
		<Dialog.Portal>
			<Dialog.Popup data-testid="content">{payload}</Dialog.Popup>
		</Dialog.Portal>
	{/snippet}
	{#if declineClose}
		<Dialog.Root {handle} bind:open {onOpenChange} children={content} />
	{:else}
		<Dialog.Root {handle} children={content} />
	{/if}
</div>
