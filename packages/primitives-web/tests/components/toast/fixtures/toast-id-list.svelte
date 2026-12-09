<!-- Each toast as a Toast.Root whose test id is its id, with a Title (test id `<id>-title`). -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} data-testid={toast.id}>
		<Toast.Title data-testid={`${toast.id}-title`} />
	</Toast.Root>
{/each}
