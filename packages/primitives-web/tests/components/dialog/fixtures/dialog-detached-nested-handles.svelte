<!-- A handle-backed help dialog enclosing a handle-backed section dialog. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { help, section }: { help: DialogHandle; section: DialogHandle } = $props();
</script>

<Dialog.Root handle={help}>
	<Dialog.Portal>
		<Dialog.Popup data-testid="help">Help</Dialog.Popup>
	</Dialog.Portal>
	<Dialog.Root handle={section}>
		<Dialog.Portal>
			<Dialog.Popup data-testid="section">Section</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</Dialog.Root>
