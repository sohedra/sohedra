<!-- Adds a toast on mount and updates it to a longer text on `update`. -->
<script lang="ts">
	import { onMount } from "svelte";

	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
	let toastId: string | null = $state(null);

	onMount(() => {
		toastId = manager.add({ id: "resizable-toast", title: "Loading", description: "Short" });
	});

	function update() {
		if (!toastId) {
			return;
		}
		manager.update(toastId, {
			title: "Success",
			description: "This content is longer than before and should cause the height to increase",
		});
	}
</script>

<div>
	<button type="button" onclick={update}>update</button>
	<Toast.Viewport>
		{#each manager.toasts as toastItem (toastItem.id)}
			<Toast.Root toast={toastItem} data-testid="toast-root" style="width: 30px">
				<Toast.Content>
					<Toast.Title>{toastItem.title}</Toast.Title>
					<Toast.Description>{toastItem.description}</Toast.Description>
				</Toast.Content>
			</Toast.Root>
		{/each}
	</Toast.Viewport>
</div>
