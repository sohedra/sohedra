<!--
  A non-modal dialog whose Portal unmounts while it stays open, as a press outside it swaps an
  element for an `Editor` field: `replaced` swaps the focused Edit button beside it (the dialog
  cancels every close); `popover` closes an unrelated popover whose Edit button has focus.
-->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { scenario, autoFocus }: { scenario: "replaced" | "popover"; autoFocus: boolean } = $props();

	let editing = $state(false);
	let actionsOpen = $state(false);

	function keepOpen(open: boolean, details: DialogRootChangeEventDetails) {
		if (!open) {
			details.cancel();
		}
	}
</script>

<div>
	<Dialog.Root
		modal={false}
		disablePointerDismissal={scenario === "popover"}
		onOpenChange={scenario === "replaced" ? keepOpen : undefined}
	>
		<Dialog.Trigger>Open dialog</Dialog.Trigger>
		{#if !editing}
			<Dialog.Portal>
				<Dialog.Popup data-testid="dialog">Dialog content</Dialog.Popup>
			</Dialog.Portal>
		{/if}
	</Dialog.Root>
</div>
{#if scenario === "replaced"}
	<div>
		{#if editing}
			<!-- svelte-ignore a11y_autofocus -->
			<input autofocus={autoFocus} aria-label="Editor" />
		{:else}
			<button onkeydown={() => (editing = true)}>Edit</button>
		{/if}
	</div>
{:else}
	<div>
		<Popover.Root open={actionsOpen && !editing} onOpenChange={(open) => (actionsOpen = open)}>
			<Popover.Trigger>Actions</Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup initialFocus={false} finalFocus={false}>
						<button onclick={() => (editing = true)}>Edit</button>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	</div>
	{#if editing}
		<!-- svelte-ignore a11y_autofocus -->
		<input autofocus={autoFocus} aria-label="Editor" />
	{/if}
{/if}
