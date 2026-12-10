<!-- The toasts of toast-page: each with every label part, or anchored in a Positioner with an arrow. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	{#if toast.positionerProps?.anchor}
		<Toast.Positioner {toast}>
			<Toast.Root {toast}>
				<Toast.Arrow />
				<Toast.Content>
					<Toast.Title />
				</Toast.Content>
			</Toast.Root>
		</Toast.Positioner>
	{:else}
		<Toast.Root {toast}>
			<Toast.Content>
				<Toast.Title />
				<Toast.Description />
				<Toast.Action />
				<Toast.Close aria-label="Dismiss"><span aria-hidden="true">×</span></Toast.Close>
			</Toast.Content>
		</Toast.Root>
	{/if}
{/each}
