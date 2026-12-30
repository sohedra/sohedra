<script lang="ts">
	import { Dialog } from "../../../../src/index.js";
	import AlertDialogApp from "./alert-dialog-app.svelte";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Dialog.Root
	defaultOpen
	onOpenChange={(open, { reason }) => void log.push(`dialog:${open}:${reason}`)}
>
	<Dialog.Portal>
		<Dialog.Backdrop />
		<Dialog.Popup id="dialog" width={30} height={16}>
			{#snippet children({ state })}
				<text id="state">{state.nestedDialogOpen ? "asking" : "-"}</text>
				<AlertDialogApp {log} />
			{/snippet}
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
