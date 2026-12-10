<!-- Toasts as a page has them: its buttons in a landmark and a portalled viewport listing the toasts. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import AxeToastApp from "./toast-page-app.svelte";
	import AxeToastList from "./toast-page-list.svelte";

	let { priority = "low" }: { priority?: "low" | "high" } = $props();
</script>

<Toast.Provider timeout={0}>
	<AxeToastApp {priority} />
	<Toast.Portal>
		<Toast.Viewport>
			<AxeToastList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
