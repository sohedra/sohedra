<!--
  A Popover open on mount beside a Dialog the app opens with `openDialog()`, which the demo can't:
  the popover's trigger was never focused, so the dialog has no reason to return focus there.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let open = $state(false);

	/** Opens the dialog, as the app's own code would. */
	export function openDialog(): void {
		open = true;
	}
</script>

<Popover.Root defaultOpen>
	<Popover.Trigger>Tip</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Popover.Close>Got it</Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<Dialog.Root bind:open>
	<Dialog.Portal>
		<Dialog.Popup>
			<Dialog.Close>Close</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
