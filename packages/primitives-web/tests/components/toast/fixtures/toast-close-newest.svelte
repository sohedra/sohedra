<!-- The demo's tree with a button that closes the newest toast. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import ToastButton from "./toast-button.svelte";
	import ViewportCloseNewestButton from "./toast-close-newest-button.svelte";
	import ToastList from "./toast-list.svelte";
</script>

<Toast.Provider>
	<Toast.Viewport data-testid="viewport">
		<ToastList />
	</Toast.Viewport>
	<ToastButton />
	<ViewportCloseNewestButton />
</Toast.Provider>
