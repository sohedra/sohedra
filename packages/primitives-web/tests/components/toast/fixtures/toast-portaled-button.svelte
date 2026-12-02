<!-- Each toast has a button moved into `document.body`, outside the toast in the DOM. -->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Toast } from "#lib/components/toast/index.js";

	import ToastButton from "./toast-button.svelte";

	const manager = Toast.useToastManager();

	const portal: Attachment<HTMLElement> = (node) => {
		node.ownerDocument.body.appendChild(node);
		return () => node.remove();
	};
</script>

<Toast.Viewport>
	{#each manager.toasts as toastItem (toastItem.id)}
		<Toast.Root toast={toastItem} data-testid="root">
			<Toast.Title>{toastItem.title}</Toast.Title>
			<button type="button" data-testid="portaled" {@attach portal}>portaled</button>
		</Toast.Root>
	{/each}
</Toast.Viewport>
<ToastButton />
