<script lang="ts">
	import { Toast, type ToastPositionerProps } from "../../../../src/index.js";

	let { positioner }: { positioner: Partial<ToastPositionerProps> } = $props();

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Positioner {...positioner} {toast} data-testid="positioner">
		<Toast.Root {toast} data-testid="toast">
			<Toast.Arrow data-testid="arrow" />
			<Toast.Title data-testid="title" />
		</Toast.Root>
	</Toast.Positioner>
{/each}
