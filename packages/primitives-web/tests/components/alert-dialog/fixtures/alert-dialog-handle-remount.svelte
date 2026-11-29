<!--
  The "rewires the trigger … after the root remounts while open" `App`: a detached trigger and a
  handle-backed Root that a button inside its popup unmounts and another button remounts.
-->
<script lang="ts">
	import type { AlertDialogHandle } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let { handle }: { handle: AlertDialogHandle } = $props();

	let mounted = $state(true);
</script>

<div>
	<AlertDialog.Trigger {handle} id="trigger">Trigger</AlertDialog.Trigger>
	{#if !mounted}
		<button type="button" onclick={() => (mounted = true)}>Remount root</button>
	{/if}

	{#if mounted}
		<AlertDialog.Root {handle}>
			<AlertDialog.Portal>
				<AlertDialog.Popup>
					Alert dialog content
					<button type="button" onclick={() => (mounted = false)}>Unmount root</button>
				</AlertDialog.Popup>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	{/if}
</div>
