<!-- A button and a toast placed against it. -->
<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";

	import { Button, keepPage, Toast, type ToastObject } from "../../../../src/index.js";

	let button: LynxElement | null = $state.raw(null);
	const toast: ToastObject<object> = $derived({
		id: "copied",
		title: "Copied",
		positionerProps: { anchor: button, side: "top" },
	});
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Toast.Provider>
		<Button bind:ref={button} data-testid="copy"><text>Copy</text></Button>
		<Toast.Viewport data-testid="viewport">
			<Toast.Positioner {toast} data-testid="positioner">
				<Toast.Root {toast} data-testid="copied"><Toast.Title /></Toast.Root>
			</Toast.Positioner>
		</Toast.Viewport>
	</Toast.Provider>
</scroll-view>
