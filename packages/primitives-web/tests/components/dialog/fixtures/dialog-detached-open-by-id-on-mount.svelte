<!--
  Two detached triggers with payloads, a Root rendering the payload, and an effect after them
  that opens the handle by the second trigger's id on mount.
-->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	import PopupRunEffect from "../../../conformance/fixtures/conformance-run-effect.svelte";

	let { handle }: { handle: DialogHandle<number> } = $props();
</script>

<Dialog.Trigger {handle} id="other" payload={9}>Other</Dialog.Trigger>
<Dialog.Trigger {handle} id="trigger" payload={5}>Trigger</Dialog.Trigger>
<Dialog.Root {handle}>
	{#snippet children({ payload })}
		<span data-testid="payload">{payload ?? "No payload"}</span>
		<Dialog.Portal>
			<Dialog.Popup>Dialog Content</Dialog.Popup>
		</Dialog.Portal>
	{/snippet}
</Dialog.Root>
<PopupRunEffect run={() => handle.open("trigger")} />
