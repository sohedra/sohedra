<!-- Each toast of the manager as a Toast.Root with every label part, a Close and an Action. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} data-testid="root">
		<Toast.Title data-testid="title" />
		<Toast.Description data-testid="description" />
		<Toast.Close aria-label="close-press" />
		<Toast.Action data-testid="action" />
	</Toast.Root>
{/each}
