<!-- A button and a toast placed against it. -->
<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { Button, Toast, type ToastObject } from "../../../../src/index.js";

	let button: OpenTUIElement | null = $state.raw(null);
	const toast: ToastObject<object> = { id: "copied", title: "Copied" };
</script>

<Toast.Provider>
	<Button bind:ref={button} id="copy" marginLeft={4} marginTop={4} width={10}
		><text>Copy</text></Button
	>
	<Toast.Viewport>
		<Toast.Positioner {toast} anchor={button} side="top" id="positioner">
			<Toast.Root {toast}><Toast.Title /></Toast.Root>
		</Toast.Positioner>
	</Toast.Viewport>
</Toast.Provider>
