<!--
  The shared "opens with a payload set programmatically" tree: two detached triggers with number
  payloads and a handle-backed Root rendering the payload.
-->
<script lang="ts">
	import type { AlertDialogHandle } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let { handle }: { handle: AlertDialogHandle<number> } = $props();
</script>

<div>
	<AlertDialog.Trigger {handle} id="trigger-1" payload={1}>Trigger 1</AlertDialog.Trigger>
	<AlertDialog.Trigger {handle} id="trigger-2" payload={2}>Trigger 2</AlertDialog.Trigger>
	<AlertDialog.Root {handle}>
		{#snippet children({ payload })}
			<AlertDialog.Portal>
				<AlertDialog.Popup data-testid="content">{payload}</AlertDialog.Popup>
			</AlertDialog.Portal>
		{/snippet}
	</AlertDialog.Root>
</div>
