<!--
  The two "synchronizes … trigger ARIA attributes when initially open with a handle" trees: a
  handle-backed Root open by default with `defaultTriggerId`, its trigger inside the Root or
  rendered before it (`detached`).
-->
<script lang="ts">
	import type { AlertDialogHandle } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let { handle, detached = false }: { handle: AlertDialogHandle; detached?: boolean } = $props();
</script>

{#if detached}
	<AlertDialog.Trigger {handle} id="trigger">Open</AlertDialog.Trigger>
{/if}
<AlertDialog.Root {handle} defaultOpen defaultTriggerId="trigger">
	{#if !detached}<AlertDialog.Trigger id="trigger">Open</AlertDialog.Trigger>{/if}
	<AlertDialog.Portal>
		<AlertDialog.Popup>Dialog</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
