<!--
  The "dirtied handle" App: first a Root on handle B alone (the dirty phase), then a trigger
  and a Root on handle A, whose handle prop can switch to B.
-->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handleA, handleB }: { handleA: DialogHandle<number>; handleB: DialogHandle<number> } =
		$props();

	let phase: "dirty" | "main" = $state("dirty");
	// svelte-ignore state_referenced_locally
	let handle = $state.raw(handleA);
</script>

{#if phase === "dirty"}
	<Dialog.Root handle={handleB}>
		{#snippet children({ payload })}
			<span data-testid="dirty-payload">{payload ?? "No payload"}</span>
			<Dialog.Portal>
				<Dialog.Popup>
					Dirty dialog
					<button type="button" onclick={() => (phase = "main")}>Unmount dirty root</button>
				</Dialog.Popup>
			</Dialog.Portal>
		{/snippet}
	</Dialog.Root>
{:else}
	<Dialog.Trigger {handle} id="trigger" payload={1}>Trigger</Dialog.Trigger>
	<button type="button" onclick={() => (handle = handleB)}>Switch to handle B</button>
	<Dialog.Root {handle}>
		{#snippet children({ payload })}
			<span data-testid="payload">{payload ?? "No payload"}</span>
			<Dialog.Portal>
				<Dialog.Popup>Dialog Content</Dialog.Popup>
			</Dialog.Portal>
		{/snippet}
	</Dialog.Root>
{/if}
