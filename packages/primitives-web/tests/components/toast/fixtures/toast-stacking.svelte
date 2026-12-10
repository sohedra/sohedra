<!-- Two toasts without a timeout, and a button closing the first. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

<button type="button" onclick={() => manager.add({ id: "t1", title: "One", timeout: 0 })}>
	add-1
</button>
<button type="button" onclick={() => manager.add({ id: "t2", title: "Two", timeout: 0 })}>
	add-2
</button>
<button type="button" onclick={() => manager.close("t1")}>close-1</button>
<Toast.Viewport>
	{#each manager.toasts as toastItem (toastItem.id)}
		<Toast.Root toast={toastItem} data-testid={`toast-${toastItem.id}`}>
			<Toast.Content data-testid={`content-${toastItem.id}`}>
				<Toast.Title />
			</Toast.Content>
		</Toast.Root>
	{/each}
</Toast.Viewport>
