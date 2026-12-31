<script lang="ts">
	import { Button, Toast } from "../../../../src/index.js";

	let { name }: { name: string } = $props();

	const manager = Toast.useToastManager();
	let id = "";
</script>

<Button data-testid={`${name} add`} ontap={() => void (id = manager.add({ title: "Draft" }))}>
	<text>Add</text>
</Button>
<Button data-testid={`${name} update`} ontap={() => manager.update(id, { title: "Draft 2" })}>
	<text>Update</text>
</Button>
<Button data-testid={`${name} close`} ontap={() => manager.close(id)}><text>Close</text></Button>
<text data-testid={`${name} count`}>{manager.toasts.length}</text>
<Toast.Viewport data-testid={name}>
	{#each manager.toasts as toast (toast.id)}
		<Toast.Root {toast} data-testid={toast.id}><Toast.Title /></Toast.Root>
	{/each}
</Toast.Viewport>
