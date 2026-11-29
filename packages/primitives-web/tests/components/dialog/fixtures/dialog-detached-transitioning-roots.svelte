<!-- An outgoing and an incoming Root on one handle, mounted by `phase` (a route transition). -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		handle,
		phase,
	}: { handle: DialogHandle; phase: "outgoing" | "overlap" | "incoming" | "single" } = $props();
</script>

{#if phase === "single"}
	<Dialog.Root {handle}>
		<Dialog.Portal>
			<Dialog.Popup>Strict Mode Dialog</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
{#if phase === "outgoing" || phase === "overlap"}
	<Dialog.Root {handle}>
		<Dialog.Portal>
			<Dialog.Popup>Outgoing</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
{#if phase === "overlap" || phase === "incoming"}
	<Dialog.Root {handle}>
		<Dialog.Portal>
			<Dialog.Popup>Incoming</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{/if}
