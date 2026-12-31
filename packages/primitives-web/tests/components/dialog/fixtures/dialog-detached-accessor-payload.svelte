<!--
  Detached triggers whose payloads read state the triggers' own button updates (the Root doesn't
  re-render for it), and a non-modal Root that calls the payload.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	const testDialog = Dialog.createHandle<() => number | undefined>();
	let payloads = $state([1, 2]);
</script>

<div>
	<div>
		<Dialog.Trigger id="trigger-1" payload={() => payloads[0]} handle={testDialog}>
			Dialog 1
		</Dialog.Trigger>
		<Dialog.Trigger id="trigger-2" payload={() => payloads[1]} handle={testDialog}>
			Dialog 2
		</Dialog.Trigger>
		<button type="button" onclick={() => (payloads = [8, 16])}>Update payloads</button>
	</div>
	<Dialog.Root modal={false} disablePointerDismissal={true} handle={testDialog}>
		{#snippet children({ payload })}
			<Dialog.Portal>
				<Dialog.Popup>
					<span data-testid="content">{payload?.()}</span>
				</Dialog.Popup>
			</Dialog.Portal>
		{/snippet}
	</Dialog.Root>
</div>
