<!-- An initially open dialog with a close button. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal>
		<Dialog.Popup>
			<Dialog.Close>Close dialog</Dialog.Close>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
