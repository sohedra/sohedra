<!-- The touch `initialFocus` tree: a non-modal dialog whose popup holds an input. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
</script>

<Dialog.Root modal={false}>
	<Dialog.Trigger>Open</Dialog.Trigger>
	<Dialog.Portal>
		<Dialog.Popup data-testid="dialog">
			<input data-testid="input" />
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
