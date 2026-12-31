<script lang="ts">
	import { Button } from "@sohedra/primitives-opentui/button";
	import { Toast } from "@sohedra/primitives-opentui/toast";

	import ToastDemoList from "./toast-demo-list.svelte";

	const manager = Toast.createToastManager();
	let count = 0;
</script>

<Button
	border
	focusedBorderColor="#38bdf8"
	alignSelf="flex-start"
	onPress={() =>
		void manager.add({ title: `Archived ${++count}`, description: "F6 moves to the toasts." })
	}
>
	<text>Archive</text>
</Button>

<Toast.Provider toastManager={manager}>
	<Toast.Portal>
		<Toast.Viewport position="absolute" right={1} top={1} width={30} gap={1}>
			<ToastDemoList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
