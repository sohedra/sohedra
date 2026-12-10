<!-- Adds one toast on mount; it has a close button. -->
<script lang="ts">
	import { onMount } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
	onMount(() => {
		manager.add({ title: "Saved" });
	});
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} data-testid="root">
		<Toast.Close data-testid="close">Close</Toast.Close>
	</Toast.Root>
{/each}
