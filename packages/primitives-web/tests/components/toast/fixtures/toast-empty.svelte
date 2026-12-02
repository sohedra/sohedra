<!-- A Provider, Portal and Viewport with no toast: the Portal resolves after mount, so the server renders nothing. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastList from "./toast-list.svelte";

	let { toastManager }: { toastManager?: Toast.Provider.Props["toastManager"] } = $props();
</script>

<Toast.Provider {toastManager}>
	<Toast.Portal data-testid="portal">
		<Toast.Viewport data-testid="viewport">
			<ToastList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
