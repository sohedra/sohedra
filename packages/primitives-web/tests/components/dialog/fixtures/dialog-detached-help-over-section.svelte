<!--
  A handle-backed help dialog whose Root encloses a section dialog; the section's popup opens
  the help dialog through the handle.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	const help = Dialog.createHandle();
</script>

<Dialog.Root handle={help}>
	<Dialog.Portal>
		<Dialog.Backdrop data-testid="help-backdrop" style="position: fixed; inset: 0" />
		<Dialog.Popup data-testid="help">Help</Dialog.Popup>
	</Dialog.Portal>
	<Dialog.Root>
		<Dialog.Trigger>Open section</Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Popup data-testid="section">
				<Dialog.Trigger handle={help}>Open help</Dialog.Trigger>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Dialog.Root>
