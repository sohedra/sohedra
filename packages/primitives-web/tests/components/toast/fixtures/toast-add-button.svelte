<!-- A button that adds a toast with the given options. -->
<script lang="ts">
	import { Toast, type ToastManagerAddOptions } from "#lib/components/toast/index.js";

	let { options }: { options: ToastManagerAddOptions<object> } = $props();

	const { add } = Toast.useToastManager();
</script>

<button type="button" onclick={() => add(options)}>add</button>
