<!-- A viewport and a dialog that adds a toast: opened by a button (`toggle`), or open already with a high priority toast. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Toast } from "#lib/components/toast/index.js";

	let { variant }: { variant: "toggle" | "high-priority" } = $props();

	const manager = Toast.useToastManager();
	let isOpen = $state(false);
</script>

<Toast.Viewport>
	{#each manager.toasts as toast (toast.id)}
		<Toast.Root {toast} data-testid="toast-root">
			<Toast.Title data-testid="toast-title">{toast.title}</Toast.Title>
			<Toast.Description data-testid="toast-description">{toast.description}</Toast.Description>
			<Toast.Close data-testid="toast-close" aria-label="close" />
		</Toast.Root>
	{/each}
</Toast.Viewport>
{#if variant === "toggle"}
	<button onclick={() => (isOpen = true)}>open dialog</button>
	<Dialog.Root bind:open={isOpen}>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup>
				<button
					onclick={() =>
						manager.add({
							title: "Toast in dialog",
							description: "This toast is in a dialog",
						})
					}
				>
					add
				</button>
				<Dialog.Close />
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	<Dialog.Root open>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup>
				<button
					onclick={() => {
						manager.add({
							title: "High priority toast",
							description: "This is urgent",
							priority: "high",
						});
					}}
				>
					add
				</button>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
