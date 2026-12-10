<!-- The button that closes the newest toast. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	const manager = Toast.useToastManager();
</script>

<button onclick={() => manager.close(manager.toasts[0]?.id)}>close newest</button>
