<!-- One provider's viewport and the buttons that add and update its toast. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	let { label, title }: { label: string; title: string } = $props();

	// Not destructured: `toasts` is a reactive getter.
	const manager = Toast.useToastManager();
	let id: string | null = null;
</script>

<Toast.Viewport>
	{#each manager.toasts as toast (toast.id)}
		<Toast.Root {toast}>
			<Toast.Title>{toast.title}</Toast.Title>
		</Toast.Root>
	{/each}
</Toast.Viewport>
<button
	onclick={() => {
		id = manager.add({ title });
	}}
>
	add {label}
</button>
<button
	onclick={() => {
		if (id) {
			manager.update(id, { title: `${title} updated` });
		}
	}}
>
	update {label}
</button>
