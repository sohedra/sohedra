<!-- Three detached triggers (the third through a `render` snippet) and a Root on one handle. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle }: { handle: DialogHandle } = $props();
</script>

<div>
	<Dialog.Trigger {handle} id="trigger-1">Trigger 1</Dialog.Trigger>
	<Dialog.Trigger {handle} id="trigger-2">Trigger 2</Dialog.Trigger>
	<Dialog.Trigger {handle} id="trigger-3">
		{#snippet render({ props, children })}
			<button {...props}>{@render children?.()}</button>
		{/snippet}
		Trigger 3
	</Dialog.Trigger>
	<Dialog.Root {handle}>
		<Dialog.Portal>
			<Dialog.Popup data-testid="popup">Content</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</div>
