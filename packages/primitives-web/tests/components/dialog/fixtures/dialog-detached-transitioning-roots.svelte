<!-- An outgoing and an incoming Root on one handle, mounted by `phase` (a route transition); `setPhase` moves it at once, in the caller's task. -->
<script lang="ts">
	import { flushSync } from "svelte";

	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	type Phase = "outgoing" | "overlap" | "incoming" | "single";

	let { handle, phase = $bindable() }: { handle: DialogHandle; phase: Phase } = $props();

	/** Moves to `next` and applies it before returning. */
	export function setPhase(next: Phase): void {
		phase = next;
		flushSync();
	}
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
