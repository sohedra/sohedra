<!-- A page with buttons, and toasts in a layer over it, by a manager the test holds. -->
<script lang="ts">
	import { Button, Toast, type ToastProviderProps } from "../../../../src/index.js";
	import ToastDemoList from "./toast-demo-list.svelte";

	let {
		manager,
		pressed = [],
		place = { top: 10 },
		...provider
	}: {
		manager: ReturnType<typeof Toast.createToastManager>;
		pressed?: string[];
		/** The edge the viewport lies at. */
		place?: { top?: number; bottom?: number };
	} & ToastProviderProps = $props();
</script>

<Toast.Provider {...provider} toastManager={manager}>
	<Button id="first" onPress={() => void pressed.push("first")}><text>First</text></Button>
	<Button id="second" onPress={() => void pressed.push("second")}><text>Second</text></Button>
	<Toast.Portal>
		<Toast.Viewport id="viewport" position="absolute" right={0} width={20} {...place}>
			<ToastDemoList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
