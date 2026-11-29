<!-- A non-modal handle-backed dialog with two detached triggers, inside an open popover. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	const dialog = Dialog.createHandle();
</script>

<Popover.Root defaultOpen>
	<Popover.Trigger>Popover trigger</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover">
				<Dialog.Root handle={dialog} modal={false}>
					<Dialog.Trigger handle={dialog}>Dialog trigger 1</Dialog.Trigger>
					<Dialog.Trigger handle={dialog}>Dialog trigger 2</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup data-testid="dialog">Dialog</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
