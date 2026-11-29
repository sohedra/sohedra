<!--
  A Popover whose Popup holds a modal Dialog with a Backdrop and, optionally, a Viewport (the case
  "nested dialog in a menu", a Popover standing in for Menu).
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { viewport = false }: { viewport?: boolean } = $props();
</script>

<Popover.Root>
	<Popover.Trigger>Open popover</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover-popup">
				<Dialog.Root>
					<Dialog.Trigger>Open dialog</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Backdrop data-testid="dialog-backdrop" style="position: fixed; inset: 0" />
						{#if viewport}
							<Dialog.Viewport data-testid="dialog-viewport" style="position: fixed; inset: 0">
								<Dialog.Popup data-testid="dialog-popup" style="width: 100px; height: 100px"
									>Dialog</Dialog.Popup
								>
							</Dialog.Viewport>
						{:else}
							<Dialog.Popup data-testid="dialog-popup">Dialog</Dialog.Popup>
						{/if}
					</Dialog.Portal>
				</Dialog.Root>
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
