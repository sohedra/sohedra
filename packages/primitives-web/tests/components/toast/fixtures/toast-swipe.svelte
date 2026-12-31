<!-- A viewport of swipeable toasts and the button that adds the `swipe-test-toast` toast. -->
<script lang="ts">
	import { Toast, type ToastManagerAddOptions } from "#lib/components/toast/index.js";

	let {
		swipeDirection,
		toastOptions = {},
	}: {
		swipeDirection: Toast.Root.Props["swipeDirection"];
		toastOptions?: Partial<ToastManagerAddOptions<object>>;
	} = $props();

	const manager = Toast.useToastManager();
</script>

<Toast.Viewport>
	{#each manager.toasts as toastItem (toastItem.id)}
		<Toast.Root toast={toastItem} data-testid="toast-root" {swipeDirection}>
			<Toast.Title>{toastItem.title}</Toast.Title>
			<Toast.Description>{toastItem.description}</Toast.Description>
		</Toast.Root>
	{/each}
</Toast.Viewport>
<button
	type="button"
	onclick={() =>
		manager.add({
			id: "swipe-test-toast",
			title: "Swipe Me",
			description: "Swipe to dismiss",
			...toastOptions,
		})
	}
>
	add toast
</button>
