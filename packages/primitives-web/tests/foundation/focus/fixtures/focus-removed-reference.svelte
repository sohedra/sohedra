<!--
  The original focus manager tests' "preserves tabbable context next to reference element if
  removed" tree on a Dialog: a `remove` button in the popup unmounts the trigger and closes, and a
  `fallback` button follows, with `tabindex="0"`: WebKit's Tab skips a button without one.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { modal = true }: { modal?: boolean } = $props();

	let open = $state(false);
	let removed = $state(false);
</script>

<Dialog.Root bind:open {modal}>
	{#if !removed}<Dialog.Trigger data-testid="reference">Open</Dialog.Trigger>{/if}
	<Dialog.Portal>
		<Dialog.Popup>
			<button
				data-testid="remove"
				onclick={() => {
					removed = true;
					open = false;
				}}
			>
				remove
			</button>
		</Dialog.Popup>
	</Dialog.Portal>
</Dialog.Root>
<button tabindex="0" data-testid="fallback">fallback</button>
