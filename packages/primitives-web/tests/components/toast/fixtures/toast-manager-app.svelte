<!-- A Toast.Provider around toast-manager-contents, for the tests that drive the manager. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ManagerContents, { type ManagerContentsProps } from "./toast-manager-contents.svelte";

	let {
		timeout,
		limit,
		toastManager,
		...contents
	}: ManagerContentsProps & {
		timeout?: number;
		limit?: number;
		toastManager?: Toast.Provider.Props["toastManager"];
	} = $props();
</script>

<Toast.Provider {timeout} {limit} {toastManager}>
	<ManagerContents {...contents} />
</Toast.Provider>
