<script lang="ts">
	import { AlertDialog } from "@sohedra/primitives-lynx/alert-dialog";
	import { Dialog } from "@sohedra/primitives-lynx/dialog";

	let last = $state("none");
	const hear =
		(name: string) =>
		(open: boolean, { reason }: { reason: string }) =>
			(last = `${name} ${open ? "opened" : "closed"} by ${reason}`);
	const button =
		"margin-top: 12px; padding: 12px; border-radius: 8px; background-color: #f5f5f5; border: 1px solid #d4d4d4";
	const viewport =
		"display: flex; flex-direction: column; align-items: center; justify-content: center";
	const popup = "width: 280px; padding: 20px; border-radius: 12px; background-color: #ffffff";
</script>

<text>{last}</text>
<Dialog.Root onOpenChange={hear("Dialog")}>
	<Dialog.Trigger style={button}><text>Rename</text></Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop class="fades" style="background-color: rgba(0, 0, 0, 0.3)" />
		<Dialog.Viewport style={viewport}>
			<Dialog.Popup class="fades" style={popup}>
				<Dialog.Title><text style="font-weight: bold">Rename the file</text></Dialog.Title>
				<input placeholder="Name" style="height: 44px; border-bottom: 1px solid #a3a3a3" />
				<Dialog.Root onOpenChange={hear("Nested dialog")}>
					<Dialog.Trigger style={button}><text>Advanced</text></Dialog.Trigger>
					<Dialog.Portal>
						<Dialog.Viewport style={viewport}>
							<Dialog.Popup style={`${popup}; background-color: #fde68a`}>
								<Dialog.Title><text>Advanced</text></Dialog.Title>
								<Dialog.Close style={button}><text>Back</text></Dialog.Close>
							</Dialog.Popup>
						</Dialog.Viewport>
					</Dialog.Portal>
				</Dialog.Root>
				<Dialog.Close style={button}><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
</Dialog.Root>

<AlertDialog.Root onOpenChange={hear("Alert")}>
	<AlertDialog.Trigger style={button}><text>Delete</text></AlertDialog.Trigger>
	<AlertDialog.Portal>
		<AlertDialog.Backdrop class="fades" style="background-color: rgba(0, 0, 0, 0.3)" />
		<AlertDialog.Viewport style={viewport}>
			<AlertDialog.Popup class="fades" style={popup}>
				<AlertDialog.Title
					><text style="font-weight: bold">Delete the file?</text></AlertDialog.Title
				>
				<AlertDialog.Description><text>It is gone for good.</text></AlertDialog.Description>
				<AlertDialog.Close style={button}><text>Keep it</text></AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Viewport>
	</AlertDialog.Portal>
</AlertDialog.Root>

<style>
	:global(.fades) {
		opacity: 1;
		transition: opacity 200ms ease-out;
	}
	:global(.fades.ui-starting-style),
	:global(.fades.ui-ending-style) {
		opacity: 0;
	}
</style>
