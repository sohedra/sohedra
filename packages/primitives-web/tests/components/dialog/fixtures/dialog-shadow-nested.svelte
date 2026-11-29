<!--
  The "closed shadow root" › `nested $name` tree: an open outer dialog whose popup holds a
  nested modal dialog, non-modal dialog or alert dialog, each portalled to the given containers.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		kind,
		outerContainer,
		nestedContainer,
		onOpenChange,
	}: {
		kind: "modal dialog" | "non-modal dialog" | "alert dialog";
		outerContainer?: HTMLElement | ShadowRoot | undefined;
		nestedContainer?: HTMLElement | ShadowRoot | undefined;
		onOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void;
	} = $props();

	const modal = $derived(kind !== "non-modal dialog");
</script>

<Dialog.Root defaultOpen {modal} {onOpenChange}>
	<Dialog.Portal container={outerContainer}>
		{#if modal}<Dialog.Backdrop />{/if}
		<Dialog.Popup data-testid="outer">
			{#if kind === "modal dialog"}
				<Dialog.Root>
					<Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
					<Dialog.Portal container={nestedContainer}>
						<Dialog.Backdrop />
						<Dialog.Popup data-testid="nested">
							<Dialog.Close data-testid="close-nested">Close</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			{:else if kind === "non-modal dialog"}
				<Dialog.Root modal={false}>
					<Dialog.Trigger data-testid="open-nested">Open nested</Dialog.Trigger>
					<Dialog.Portal container={nestedContainer}>
						<Dialog.Popup data-testid="nested">
							<Dialog.Close data-testid="close-nested">Close</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			{:else}
				<AlertDialog.Root>
					<AlertDialog.Trigger data-testid="open-nested">Open nested</AlertDialog.Trigger>
					<AlertDialog.Portal container={nestedContainer}>
						<AlertDialog.Backdrop />
						<AlertDialog.Popup data-testid="nested">
							<AlertDialog.Close data-testid="close-nested">Close</AlertDialog.Close>
						</AlertDialog.Popup>
					</AlertDialog.Portal>
				</AlertDialog.Root>
			{/if}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
