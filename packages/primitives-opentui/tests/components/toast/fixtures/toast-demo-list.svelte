<!-- Every toast of the provider around it. -->
<script lang="ts">
	import { Toast } from "../../../../src/index.js";

	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} id={toast.id}>
		<Toast.Content id={`${toast.id}-content`}>
			<Toast.Title id={`${toast.id}-title`} />
			<Toast.Description id={`${toast.id}-description`} />
			<Toast.Action id={`${toast.id}-action`} />
			<Toast.Close id={`${toast.id}-close`}><text>x</text></Toast.Close>
		</Toast.Content>
	</Toast.Root>
{/each}
