<!--
  The `nested dialog count` trees. `variant`: - `three`: three dialogs nested in each other's
  popups (triggers "Trigger 0/1/2", closes "Close 1/2"); - `unmount-open`: a nested dialog
  removed by a "toggle" button outside the dialogs while open; - `unmount-closed`; - `siblings`:
  two dialogs nested side by side in an open one ("popup0"), opened by `openA` and `openB`.
-->
<script lang="ts">
	import { AlertDialog } from "#lib/components/alert-dialog/index.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		variant,
		openA = false,
		openB = false,
	}: {
		variant: "three" | "unmount-open" | "unmount-closed" | "siblings" | "alert";
		openA?: boolean;
		openB?: boolean;
	} = $props();

	let showNested = $state(true);
</script>

{#if variant === "three"}
	<Dialog.Root>
		<Dialog.Trigger>Trigger 0</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup0">
				<Dialog.Root>
					<Dialog.Trigger>Trigger 1</Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Popup data-testid="popup1">
							<Dialog.Root>
								<Dialog.Trigger>Trigger 2</Dialog.Trigger>
								<Dialog.Portal>
									<Dialog.Popup data-testid="popup2">
										<Dialog.Close>Close 2</Dialog.Close>
									</Dialog.Popup>
								</Dialog.Portal>
							</Dialog.Root>
							<Dialog.Close>Close 1</Dialog.Close>
						</Dialog.Popup>
					</Dialog.Portal>
				</Dialog.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else if variant === "unmount-open"}
	<button onclick={() => (showNested = !showNested)}>toggle</button>
	<Dialog.Root>
		<Dialog.Trigger>Trigger 0</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup0">
				{#if showNested}
					<Dialog.Root>
						<Dialog.Trigger>Trigger 1</Dialog.Trigger>
						<Dialog.Portal>
							<Dialog.Popup data-testid="popup1">
								<Dialog.Close>Close 1</Dialog.Close>
							</Dialog.Popup>
						</Dialog.Portal>
					</Dialog.Root>
				{/if}
				<Dialog.Close>Close 0</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else if variant === "unmount-closed"}
	<Dialog.Root>
		<Dialog.Trigger>Trigger 0</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup0">
				{#if showNested}
					<Dialog.Root>
						<Dialog.Trigger />
						<Dialog.Portal>
							<Dialog.Popup />
						</Dialog.Portal>
					</Dialog.Root>
				{/if}
				<button onclick={() => (showNested = !showNested)}>toggle</button>
				<Dialog.Close>Close 0</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else if variant === "siblings"}
	<Dialog.Root defaultOpen>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup0">
				<Dialog.Root open={openA}>
					<Dialog.Portal>
						<Dialog.Popup data-testid="popupA" />
					</Dialog.Portal>
				</Dialog.Root>
				<Dialog.Root open={openB}>
					<Dialog.Portal>
						<Dialog.Popup data-testid="popupB" />
					</Dialog.Portal>
				</Dialog.Root>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	<Dialog.Root>
		<Dialog.Trigger>Open Dialog</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="parent-dialog">
				<AlertDialog.Root>
					<AlertDialog.Trigger>Open Alert</AlertDialog.Trigger>
					<AlertDialog.Portal>
						<AlertDialog.Popup data-testid="nested-alert">
							<AlertDialog.Close>Close Alert</AlertDialog.Close>
						</AlertDialog.Popup>
					</AlertDialog.Portal>
				</AlertDialog.Root>
				<Dialog.Close>Close Dialog</Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
