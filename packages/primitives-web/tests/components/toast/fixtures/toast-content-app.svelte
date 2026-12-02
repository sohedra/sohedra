<!-- An add button, and a Toast.Content named by its title for every toast it adds. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
	let count = $state(0);
</script>

<button
	type="button"
	onclick={() => {
		const next = count + 1;
		count = next;
		manager.add({ title: `toast-${next}` });
	}}
>
	add
</button>
<Toast.Viewport data-testid="viewport">
	{#each manager.toasts as toast (toast.id)}
		<Toast.Root {toast}>
			<Toast.Content data-testid={`content-${toast.title}`}>
				<Toast.Title />
			</Toast.Content>
		</Toast.Root>
	{/each}
</Toast.Viewport>
