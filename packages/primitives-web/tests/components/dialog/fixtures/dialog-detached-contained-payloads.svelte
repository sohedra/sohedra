<!-- Two triggers inside the Root with payloads the popup's button updates. -->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let payloads = $state([1, 2]);
</script>

<div>
	<Dialog.Root>
		{#snippet children({ payload })}
			<Dialog.Trigger id="trigger-1" payload={payloads[0]}>Dialog 1</Dialog.Trigger>
			<Dialog.Trigger id="trigger-2" payload={payloads[1]}>Dialog 2</Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Popup>
					<span data-testid="content">{payload}</span>
					<button type="button" onclick={() => (payloads = [8, 16])}>Update payloads</button>
				</Dialog.Popup>
			</Dialog.Portal>
		{/snippet}
	</Dialog.Root>
</div>
