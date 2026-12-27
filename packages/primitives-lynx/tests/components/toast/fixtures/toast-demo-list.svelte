<!-- Every toast of the provider around it. -->
<script lang="ts">
	import { Toast, type ToastRootProps } from "../../../../src/index.js";

	let { swipeDirection }: Pick<ToastRootProps, "swipeDirection"> = $props();
	const manager = Toast.useToastManager();
</script>

{#each manager.toasts as toast (toast.id)}
	<Toast.Root {toast} {swipeDirection} data-testid={toast.id}>
		<Toast.Content data-testid={`${toast.id}-content`}>
			<Toast.Title data-testid={`${toast.id}-title`} />
			<Toast.Description data-testid={`${toast.id}-description`} />
			<Toast.Action data-testid={`${toast.id}-action`} />
			<Toast.Close data-testid={`${toast.id}-close`}><text>x</text></Toast.Close>
		</Toast.Content>
	</Toast.Root>
{/each}
