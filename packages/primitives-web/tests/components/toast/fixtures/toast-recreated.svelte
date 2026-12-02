<!-- A list that renders copies of the toasts, which are not referentially equal. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { many = false }: { many?: boolean } = $props();

	const manager = Toast.useToastManager();

	// Create new objects - this breaks referential equality
	const transformedToasts = $derived(manager.toasts.map((t) => ({ ...t })));

	function add() {
		if (many) {
			manager.add({ title: "Toast 1" });
			manager.add({ title: "Toast 2" });
			manager.add({ title: "Toast 3" });
		} else {
			manager.add({ id: "test-toast", title: "Test Title", description: "Test Description" });
		}
	}
</script>

<Toast.Viewport>
	{#each transformedToasts as toastItem (toastItem.id)}
		{#if many}
			<Toast.Root toast={toastItem} data-testid={`toast-${toastItem.id}`}>
				<Toast.Title>{toastItem.title}</Toast.Title>
			</Toast.Root>
		{:else}
			<Toast.Root toast={toastItem} data-testid="toast-root">
				<Toast.Title>{toastItem.title}</Toast.Title>
				<Toast.Description>{toastItem.description}</Toast.Description>
				<Toast.Close data-testid="toast-close">Close</Toast.Close>
			</Toast.Root>
		{/if}
	{/each}
</Toast.Viewport>
<button type="button" onclick={add}>{many ? "add toasts" : "add toast"}</button>
