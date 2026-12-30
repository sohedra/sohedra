<script lang="ts">
	import {
		AlertDialog,
		Dialog,
		type DialogRootChangeEventDetails,
		Input,
	} from "../../../../src/index.js";

	let {
		isInside = false,
	}: { log?: string[]; /** Whether the question is in the dialog's popup. */ isInside?: boolean } =
		$props();

	let isAsking = $state(false);
	let draft = $state("");

	function askFirst(open: boolean, details: DialogRootChangeEventDetails) {
		if (!open && draft !== "") {
			details.cancel();
			isAsking = true;
		}
	}
</script>

{#snippet question()}
	<AlertDialog.Root bind:open={isAsking}>
		<AlertDialog.Portal>
			<AlertDialog.Viewport alignItems="center" justifyContent="center">
				<AlertDialog.Popup id="question" border>
					<AlertDialog.Title><text>Discard?</text></AlertDialog.Title>
					<AlertDialog.Close id="go back"><text>Go back</text></AlertDialog.Close>
				</AlertDialog.Popup>
			</AlertDialog.Viewport>
		</AlertDialog.Portal>
	</AlertDialog.Root>
{/snippet}

<Dialog.Root onOpenChange={askFirst}>
	<Dialog.Trigger id="trigger"><text>Write</text></Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Backdrop id="backdrop" />
		<Dialog.Popup id="popup" position="absolute" top={2} border>
			<Input id="draft" width={12} bind:value={draft} />
			{#if isInside}{@render question()}{/if}
		</Dialog.Popup>
	</Dialog.Portal>
	{#if !isInside}{@render question()}{/if}
</Dialog.Root>
