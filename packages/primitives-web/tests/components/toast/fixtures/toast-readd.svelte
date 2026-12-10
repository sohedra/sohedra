<!-- Buttons that add and close the `save` toast, for re-adding an ending toast. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { swipeDirection }: { swipeDirection?: Toast.Root.Props["swipeDirection"] } = $props();

	const manager = Toast.useToastManager();
</script>

<button type="button" onclick={() => manager.add({ id: "save", title: "Saved", timeout: 0 })}>
	add
</button>
<button type="button" onclick={() => manager.close("save")}>close</button>
<Toast.Viewport>
	{#each manager.toasts as toastItem (toastItem.id)}
		<Toast.Root toast={toastItem} data-testid="toast-root" {swipeDirection}>
			<Toast.Title />
		</Toast.Root>
	{/each}
</Toast.Viewport>
