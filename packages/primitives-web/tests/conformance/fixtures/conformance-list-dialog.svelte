<!--
  A list popup's fixture inside an open modal Dialog's popup (`data-testid="dialog"`): Escape in the
  list closes the list only, and the next Escape the dialog.
-->
<script lang="ts">
	import type { Component } from "svelte";

	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		demo: Demo,
		demoProps,
	}: {
		// oxlint-disable-next-line typescript/no-explicit-any -- each list's fixture has its own props
		demo: Component<any>;
		demoProps: Record<string, unknown>;
	} = $props();
</script>

<Dialog.Root defaultOpen>
	<Dialog.Portal>
		<Dialog.Popup data-testid="dialog" aria-label="Dialog" style="position: relative">
			<Demo {...demoProps} />
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
