<!--
  Two popovers; the second's "Rename" asks for a rename that starts once it closed: its trigger
  hides and a text field (focusing itself unless `autofocus` is false) takes its place. The demo
  has one popover.
-->
<script lang="ts">
	import { Popover } from "#lib/components/popover/index.js";

	let { autofocus = true }: { autofocus?: boolean } = $props();

	let renaming = $state(false);
	// Read only in the close callback, so not reactive.
	let renameRequested = false;
</script>

<Popover.Root>
	<Popover.Trigger>Other</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<button type="button">Item</button>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
<!-- svelte-ignore a11y_autofocus -->
{#if renaming}<input aria-label="Name" {autofocus} />{/if}
<Popover.Root
	onOpenChangeComplete={(open) => {
		if (!open && renameRequested) {
			renameRequested = false;
			renaming = true;
		}
	}}
>
	<Popover.Trigger hidden={renaming}>Actions</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup>
				<Popover.Close onclick={() => (renameRequested = true)}>Rename</Popover.Close>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
