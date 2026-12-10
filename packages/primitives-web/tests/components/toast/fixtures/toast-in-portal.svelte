<!-- A toast stack in Toast.Portal, with a page button outside it. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import PinPortalList from "./toast-in-portal-list.svelte";
</script>

<Toast.Provider timeout={0}>
	<button type="button" data-testid="outside">Outside</button>
	<Toast.Portal>
		<Toast.Viewport data-testid="viewport">
			<PinPortalList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
