<!-- A Provider and Viewport listing each toast with every part, and the button that adds one. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastButton from "./toast-button.svelte";
	import ToastList from "./toast-list.svelte";

	let {
		timeout,
		limit,
		toastManager,
	}: { timeout?: number; limit?: number; toastManager?: Toast.Provider.Props["toastManager"] } =
		$props();
</script>

<Toast.Provider {timeout} {limit} {toastManager}>
	<Toast.Viewport data-testid="viewport">
		<ToastList />
	</Toast.Viewport>
	<ToastButton />
</Toast.Provider>
