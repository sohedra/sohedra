<!--
  The TestDialog with a nested popup in its Popup, a Popover standing in for Menu: a modal
  Popover (with its internal backdrop) inside a Dialog with the given modality.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { modal = true }: { modal?: boolean | "trap-focus" } = $props();
</script>

<button>Outside</button>
<Dialog.Root {modal}>
	<Dialog.Trigger>Open</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Popup data-testid="dialog-popup">
			<Popover.Root modal>
				<Popover.Trigger>Open popover</Popover.Trigger>
				<Popover.Portal>
					<Popover.Positioner data-testid="popover-positioner">
						<Popover.Popup data-testid="popover-popup">
							<button>Inside popover</button>
						</Popover.Popup>
					</Popover.Positioner>
				</Popover.Portal>
			</Popover.Root>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
