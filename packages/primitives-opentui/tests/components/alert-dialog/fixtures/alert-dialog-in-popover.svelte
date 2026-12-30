<script lang="ts">
	import { Popover } from "../../../../src/index.js";
	import AlertDialogApp from "./alert-dialog-app.svelte";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Popover.Root onOpenChange={(open, { reason }) => void log.push(`popover:${open}:${reason}`)}>
	<Popover.Trigger id="files"><text>Files</text></Popover.Trigger>
	<Popover.Portal>
		<Popover.Positioner align="start">
			<Popover.Popup id="panel" width={24} height={8}>
				<AlertDialogApp {log} />
			</Popover.Popup>
		</Popover.Positioner>
	</Popover.Portal>
</Popover.Root>
