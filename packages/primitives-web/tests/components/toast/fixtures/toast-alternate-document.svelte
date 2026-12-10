<!-- A viewport portalled into the element of another document. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ViewportAlternateControls from "./toast-alternate-controls.svelte";
	import ToastList from "./toast-list.svelte";

	let { portalContainer }: { portalContainer: HTMLElement } = $props();
</script>

<Toast.Provider timeout={0}>
	<Toast.Portal container={portalContainer}>
		<Toast.Viewport data-testid="alternate-viewport">
			<ToastList />
		</Toast.Viewport>
	</Toast.Portal>
	<ViewportAlternateControls />
</Toast.Provider>
