<!-- A page with buttons, and toasts in a layer over it, by a manager the test holds. -->
<script lang="ts">
	import {
		Button,
		Toast,
		type ToastProviderProps,
		type ToastRootProps,
	} from "../../../../src/index.js";
	import ToastDemoList from "./toast-demo-list.svelte";

	let {
		manager,
		pressed = [],
		swipeDirection,
		...provider
	}: {
		manager: ReturnType<typeof Toast.createToastManager>;
		pressed?: string[];
	} & ToastProviderProps &
		Pick<ToastRootProps, "swipeDirection"> = $props();
</script>

<Toast.Provider {...provider} toastManager={manager}>
	<Button data-testid="first" ontap={() => void pressed.push("first")}><text>First</text></Button>
	<Button data-testid="second" ontap={() => void pressed.push("second")}><text>Second</text></Button
	>
	<Toast.Portal>
		<Toast.Viewport data-testid="viewport" style="position: absolute; bottom: 0">
			<ToastDemoList {swipeDirection} />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
