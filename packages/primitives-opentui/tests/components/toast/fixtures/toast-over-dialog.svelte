<!-- An open dialog that says what it did in a toast, which the app draws over it. -->
<script lang="ts">
	import { Button, Dialog, Toast } from "../../../../src/index.js";
	import ToastAppList from "./toast-app-list.svelte";

	let { log = [] }: { log?: string[] } = $props();

	const manager = Toast.createToastManager();
</script>

<Toast.Provider timeout={0} toastManager={manager}>
	<Toast.Portal zIndex={1}>
		<Toast.Viewport top={0} right={0} width={20}><ToastAppList {log} toast={{}} /></Toast.Viewport>
	</Toast.Portal>
	<Dialog.Root
		defaultOpen
		onOpenChange={(open, { reason }) => void log.push(`dialog:${open}:${reason}`)}
	>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup id="popup" top={8} border>
				<Button id="save" onPress={() => void manager.add({ id: "a", title: "Saved" })}
					><text>Save</text></Button
				>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Toast.Provider>
