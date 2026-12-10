<!-- The `prop: keepMounted` tree: a closed, non-modal dialog whose Portal gets `keepMounted`. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { keepMounted }: { keepMounted?: boolean } = $props();
</script>

<Dialog.Root open={false} modal={false}>
	<Dialog.Portal {keepMounted}>
		<Dialog.Popup />
	</Dialog.Portal>
</Dialog.Root>
