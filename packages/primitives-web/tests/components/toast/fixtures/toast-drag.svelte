<!-- A viewport of toasts with the default swipe directions and a Content, and the button that adds one. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

<Toast.Viewport>
	{#each manager.toasts as toastItem (toastItem.id)}
		<Toast.Root toast={toastItem} data-testid="toast-root">
			<Toast.Content data-testid="toast-content">
				<Toast.Title>{toastItem.title}</Toast.Title>
				<Toast.Description>{toastItem.description}</Toast.Description>
			</Toast.Content>
		</Toast.Root>
	{/each}
</Toast.Viewport>
<button type="button" onclick={() => manager.add({ title: "T", description: "D" })}>
	add toast
</button>
