<!-- A button and a toast placed against it. -->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Button, Toast, type ToastObject } from "../../../../src/index.js";

	let button: LynxElement | null = $state.raw(null);
	const toast: ToastObject<object> = { id: "copied", title: "Copied" };
</script>

<Toast.Provider>
	<Button bind:ref={button} data-testid="copy"><text>Copy</text></Button>
	<Toast.Viewport>
		<Toast.Positioner {toast} anchor={button} side="top" data-testid="positioner">
			<Toast.Root {toast}><Toast.Title /></Toast.Root>
		</Toast.Positioner>
	</Toast.Viewport>
</Toast.Provider>
