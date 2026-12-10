<!-- The "touch outside press" tree: an outside button and an open dialog without a backdrop. -->
<script lang="ts">
	import type { DialogRootChangeEventDetails } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		modal = false,
		onOpenChange,
	}: {
		modal?: boolean | "trap-focus";
		onOpenChange?: (open: boolean, details: DialogRootChangeEventDetails) => void;
	} = $props();
</script>

<div>
	<button data-testid="outside">Outside</button>
	<Dialog.Root defaultOpen {modal} {onOpenChange}>
		<Dialog.Portal>
			<Dialog.Popup>Dialog</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</div>
