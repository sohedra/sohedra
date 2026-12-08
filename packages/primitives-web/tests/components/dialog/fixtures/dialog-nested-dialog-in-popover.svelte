<!--
  A Popover whose Popup holds a modal Dialog with a Backdrop and, optionally, a Viewport (the case
  "nested dialog in a menu", a Popover standing in for Menu); `onPopoverOpenChange` and
  `disablePointerDismissal` go to the Popover's and the Dialog's Root.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import type { PopoverRootChangeEventDetails } from "#lib/components/popover/popover-types.js";

	let {
		viewport = false,
		disablePointerDismissal = false,
		onPopoverOpenChange,
	}: {
		viewport?: boolean;
		disablePointerDismissal?: boolean;
		onPopoverOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
	} = $props();
</script>

<Popover.Root onOpenChange={onPopoverOpenChange}>
	<Popover.Trigger>Open popover</Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner>
			<Popover.Popup data-testid="popover-popup">
				<Dialog.Root {disablePointerDismissal}>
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
