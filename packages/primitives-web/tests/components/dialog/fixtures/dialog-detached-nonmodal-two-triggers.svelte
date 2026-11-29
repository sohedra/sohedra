<!-- Two detached triggers and a non-modal Root on one handle. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	const testDialog = Dialog.createHandle();
</script>

<Dialog.Trigger handle={testDialog}>Trigger 1</Dialog.Trigger>
<Dialog.Trigger handle={testDialog}>Trigger 2</Dialog.Trigger>
<Dialog.Root handle={testDialog} modal={false}>
	<Dialog.Portal>
		<Dialog.Popup>Dialog Content</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
