<!-- Buttons that add and close a toast, for the viewport portalled into another document. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

<button type="button" onclick={() => manager.add({ title: "title" })}>add alternate toast</button>
<button type="button" onclick={() => manager.close(manager.toasts[0]?.id)}>
	close alternate toast
</button>
