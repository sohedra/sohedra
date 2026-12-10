<!-- Roots keyed by index, so each add shifts every retained root onto another toast. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { swipeDirection }: { swipeDirection?: Toast.Root.Props["swipeDirection"] } = $props();

	const manager = Toast.useToastManager();
</script>

<button type="button" onclick={() => manager.add({ title: "Saved", timeout: 0 })}>add</button>
<Toast.Viewport>
	{#each manager.toasts as toastItem, index (index)}
		<Toast.Root toast={toastItem} data-testid={`root-${index}`} {swipeDirection}>
			<Toast.Title />
		</Toast.Root>
	{/each}
</Toast.Viewport>
