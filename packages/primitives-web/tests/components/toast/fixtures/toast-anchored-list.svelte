<!-- Each toast in a Toast.Positioner named by its id, with an optional Toast.Arrow. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let {
		positionerProps = {},
		arrow = false,
	}: { positionerProps?: Record<string, unknown>; arrow?: boolean } = $props();

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Positioner {toast} data-testid={toast.id} {...positionerProps}>
		<Toast.Root {toast}>
			{#if arrow}<Toast.Arrow data-testid="arrow" />{/if}
			<Toast.Title />
		</Toast.Root>
	</Toast.Positioner>
{/each}
