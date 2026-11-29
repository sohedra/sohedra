<!--
  An initially open parent dialog holding an open nested dialog, then a closed handle-backed one
  (after the open sibling, so it mounts last). The parent popup has text, so it has a box for
  `toBeVisible`.
-->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		onOpenChange,
	}: { onOpenChange: (open: boolean, details: DialogRootChangeEventDetails) => void } = $props();

	const handle = Dialog.createHandle();
</script>

<Dialog.Root defaultOpen {onOpenChange}>
	<Dialog.Portal>
		<Dialog.Backdrop data-testid="parent-backdrop" style="position: fixed; inset: 0" />
		<Dialog.Popup data-testid="parent">
			Parent
			<Dialog.Root defaultOpen>
				<Dialog.Portal>
					<Dialog.Popup data-testid="nested">Nested</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
			<Dialog.Root {handle}>
				<Dialog.Portal>
					<Dialog.Popup>Closed</Dialog.Popup>
				</Dialog.Portal>
			</Dialog.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
