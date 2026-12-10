<!-- Adds two toasts on mount; each has a close button. -->
<script lang="ts">
	import { onMount } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
	onMount(() => {
		manager.add({ title: "First" });
		manager.add({ title: "Second" });
	});
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} data-testid={`root-${toast.title}`} style="height: 40px">
		<Toast.Close data-testid={`close-${toast.title}`}>Close</Toast.Close>
	</Toast.Root>
{/each}
