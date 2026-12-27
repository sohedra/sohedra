<!-- An alert dialog over a page, and what happened. -->
<script lang="ts">
	import { AlertDialog, type AlertDialogRootProps } from "../../../../src/index.js";

	let { log = [], ...root }: { log?: string[] } & AlertDialogRootProps = $props();
</script>

<AlertDialog.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)} {...root}>
	<AlertDialog.Trigger data-testid="trigger"><text>Leave</text></AlertDialog.Trigger>
	<AlertDialog.Portal>
		<AlertDialog.Backdrop data-testid="backdrop" />
		<AlertDialog.Viewport data-testid="viewport">
			<AlertDialog.Popup data-testid="popup">
				<AlertDialog.Title><text>Leave the page?</text></AlertDialog.Title>
				<AlertDialog.Description><text>What you wrote is lost.</text></AlertDialog.Description>
				<AlertDialog.Close data-testid="close"><text>Stay</text></AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Viewport>
	</AlertDialog.Portal>
</AlertDialog.Root>
