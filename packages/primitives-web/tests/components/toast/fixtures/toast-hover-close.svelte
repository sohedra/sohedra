<!-- A stack at the bottom of the window: closing its top toast shrinks it from under the pointer. -->
<script lang="ts">
	import { Toast } from "#lib/components/toast/index.js";

	import PinHoverCloseList from "./toast-hover-close-list.svelte";
</script>

<Toast.Provider timeout={0}>
	<Toast.Viewport
		data-testid="viewport"
		style="position: fixed; right: 16px; bottom: 16px; width: 200px"
	>
		<PinHoverCloseList />
	</Toast.Viewport>
</Toast.Provider>
