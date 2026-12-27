<!-- A page with buttons, and toasts in a layer over it, by a manager the test holds. -->
<script lang="ts">
	import { Button, Toast, type ToastProviderProps } from "../../../../src/index.js";
	import ToastDemoList from "./toast-demo-list.svelte";

	let {
		manager,
		pressed = [],
		...provider
	}: {
		manager: ReturnType<typeof Toast.createToastManager>;
		pressed?: string[];
	} & ToastProviderProps = $props();
</script>

<Toast.Provider {...provider} toastManager={manager}>
	<Button data-testid="first" ontap={() => void pressed.push("first")}><text>First</text></Button>
	<Button data-testid="second" ontap={() => void pressed.push("second")}><text>Second</text></Button
	>
	<Toast.Portal>
		<Toast.Viewport data-testid="viewport" style="position: absolute; bottom: 0">
			<ToastDemoList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
