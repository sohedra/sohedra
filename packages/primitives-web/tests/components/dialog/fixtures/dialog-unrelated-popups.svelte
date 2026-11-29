<!--
  A Dialog and a Popover that isn't nested in it, as siblings: `first` picks which comes first in
  the markup, the dialog's popup apart from the popover's. The popover has a Close part, so a modal
  one traps focus. Both open on mount with
  `defaultOpen`, or together from the "Open both" button; "Close both" in the dialog closes both.
-->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";
	import type { PopoverRootChangeEventDetails } from "#lib/components/popover/popover-types.js";

	let {
		first = "dialog",
		dialogModal = true,
		popoverModal = false,
		defaultOpen = false,
		keepMounted = false,
		onDialogOpenChange,
		onPopoverOpenChange,
	}: {
		first?: "dialog" | "popover";
		dialogModal?: boolean | "trap-focus";
		popoverModal?: boolean | "trap-focus";
		defaultOpen?: boolean;
		keepMounted?: boolean;
		onDialogOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void;
		onPopoverOpenChange?: (open: boolean, details: PopoverRootChangeEventDetails) => void;
	} = $props();

	let dialogOpen = $state<boolean | undefined>(undefined);
	let popoverOpen = $state<boolean | undefined>(undefined);

	function openBoth() {
		dialogOpen = true;
		popoverOpen = true;
	}

	function closeBoth() {
		dialogOpen = false;
		popoverOpen = false;
	}
</script>

{#snippet dialog()}
	<Dialog.Root
		bind:open={dialogOpen}
		{defaultOpen}
		modal={dialogModal}
		onOpenChange={onDialogOpenChange}
	>
		<Dialog.Trigger>Open dialog</Dialog.Trigger>
		<Dialog.Portal data-testid="dialog-portal" {keepMounted}>
			<Dialog.Popup data-testid="dialog-popup" style="position: fixed; top: 200px; left: 300px">
				<button>Inside dialog</button>
				<button onclick={closeBoth}>Close both</button>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/snippet}

{#snippet popover()}
	<Popover.Root
		bind:open={popoverOpen}
		{defaultOpen}
		modal={popoverModal}
		onOpenChange={onPopoverOpenChange}
	>
		<Popover.Trigger>Open popover</Popover.Trigger>
		<Popover.Portal data-testid="popover-portal">
			<Popover.Positioner>
				<Popover.Popup data-testid="popover-popup">
					<button>Inside popover</button>
					<Popover.Close>Close popover</Popover.Close>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/snippet}

<button onclick={openBoth}>Open both</button>
{#if first === "dialog"}
	{@render dialog()}
	{@render popover()}
{:else}
	{@render popover()}
	{@render dialog()}
{/if}
