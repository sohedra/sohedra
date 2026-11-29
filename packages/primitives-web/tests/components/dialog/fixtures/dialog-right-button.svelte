<!-- The "does not close on a right-button outside press" tree. -->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		onOpenChange,
	}: { onOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void } = $props();
</script>

<div>
	<button data-testid="outside">Outside</button>
	<Dialog.Root defaultOpen modal="trap-focus" {onOpenChange}>
		<Dialog.Portal>
			<Dialog.Popup>Dialog</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</div>
