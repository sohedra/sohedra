<script lang="ts">
	import { Toast } from "@sohedra/primitives-lynx/toast";

	import ToastDemoList from "./toast-demo-list.svelte";

	const manager = Toast.createToastManager();
	let count = $state(0);
	let last = $state("none");
	const button =
		"margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #f5f5f5; border: 1px solid #d4d4d4";

	function archive() {
		const number = ++count;
		manager.add({
			title: `Archived ${number}`,
			description: "The thread left your inbox.",
			actionProps: { children: "Undo", ontap: () => (last = `undid ${number}`) },
			onClose: () => (last = `closed ${number}`),
		});
	}
</script>

<text>{last}</text>
<view
	style={button}
	accessibility-element={true}
	accessibility-traits="button"
	accessibility-label="Archive"
	ontap={archive}
>
	<text>Archive</text>
</view>
<input placeholder="Type while a toast shows" style="margin-top: 12px; height: 44px" />

<Toast.Provider toastManager={manager}>
	<Toast.Portal>
		<Toast.Viewport style="position: absolute; left: 24px; right: 24px; bottom: 48px; height: 76px">
			<ToastDemoList />
		</Toast.Viewport>
	</Toast.Portal>
</Toast.Provider>
