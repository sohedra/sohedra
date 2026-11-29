<!--
  An alert dialog with a trigger and a Close button in its popup, open by default or not; the
  trees of `does not close when the backdrop is clicked` and `modality`, and of the shared
  `onOpenChange` and `actionsRef` cases (`actionsRef` is `bind:this`, whose `close()`
  and `unmount()` this fixture exports).
-->
<script lang="ts">
	import type { AlertDialogRootProps } from "#lib/components/alert-dialog/alert-dialog-types.js";
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";

	let {
		rootProps = {},
		triggerLabel = "Open",
		withTrigger = true,
		withClose = true,
		closeLabel = "Close",
	}: {
		rootProps?: Partial<AlertDialogRootProps>;
		triggerLabel?: string;
		withTrigger?: boolean;
		withClose?: boolean;
		closeLabel?: string;
	} = $props();

	let root: AlertDialog.Root.Actions | undefined = $state();

	export function close() {
		root?.close();
	}

	export function unmount() {
		root?.unmount();
	}
</script>

<AlertDialog.Root bind:this={root} {...rootProps}>
	{#if withTrigger}<AlertDialog.Trigger>{triggerLabel}</AlertDialog.Trigger>{/if}
	<AlertDialog.Portal>
		<AlertDialog.Popup>
			<!-- Vitest's `toBeVisible` needs a non-empty box (a jsdom matcher doesn't). -->
			{#if withClose}<AlertDialog.Close>{closeLabel}</AlertDialog.Close>{:else}Dialog{/if}
		</AlertDialog.Popup>
	</AlertDialog.Portal>
</AlertDialog.Root>
