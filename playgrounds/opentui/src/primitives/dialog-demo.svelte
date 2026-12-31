<script lang="ts">
	import { AlertDialog } from "@sohedra/primitives-opentui/alert-dialog";
	import { Dialog } from "@sohedra/primitives-opentui/dialog";

	const FOCUS = "#38bdf8";
	const popup = { border: true, backgroundColor: "#1e293b", paddingLeft: 1, paddingRight: 1 };
</script>

<Dialog.Root>
	<Dialog.Trigger border focusedBorderColor={FOCUS} alignSelf="flex-start">
		<text>Rename</text>
	</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop backgroundColor="#00000080" />
		<Dialog.Viewport alignItems="center" justifyContent="center">
			<Dialog.Popup {...popup} width={32}>
				<Dialog.Title><text>Rename the file</text></Dialog.Title>
				<input placeholder="Name" />
				<Dialog.Close border focusedBorderColor={FOCUS}><text>Done</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Viewport>
	</Dialog.Portal>
</Dialog.Root>
<AlertDialog.Root>
	<AlertDialog.Trigger border focusedBorderColor={FOCUS} alignSelf="flex-start">
		<text>Delete</text>
	</AlertDialog.Trigger>
	<AlertDialog.Portal>
		<AlertDialog.Backdrop backgroundColor="#00000080" />
		<AlertDialog.Viewport alignItems="center" justifyContent="center">
			<AlertDialog.Popup {...popup} width={32}>
				<AlertDialog.Title><text>Delete the file?</text></AlertDialog.Title>
				<AlertDialog.Description><text>It is gone for good.</text></AlertDialog.Description>
				<AlertDialog.Close border focusedBorderColor={FOCUS}>
					<text>Keep it</text>
				</AlertDialog.Close>
			</AlertDialog.Popup>
		</AlertDialog.Viewport>
	</AlertDialog.Portal>
</AlertDialog.Root>
