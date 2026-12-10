<!--
  Detached triggers (with optional payloads) that stay mounted while the handle's Root is
  unmounted from inside its popup and remounted with a button. The Root renders its payload.
-->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let {
		handle,
		triggers = [],
	}: {
		handle: DialogHandle<number>;
		triggers?: { id: string; label: string; payload?: number }[];
	} = $props();

	let mounted = $state(true);
</script>

<div>
	{#each triggers as trigger (trigger.id)}
		<Dialog.Trigger {handle} id={trigger.id} payload={trigger.payload}
			>{trigger.label}</Dialog.Trigger
		>
	{/each}
	{#if !mounted}
		<button type="button" onclick={() => (mounted = true)}>Remount root</button>
	{/if}
	{#if mounted}
		<Dialog.Root {handle}>
			{#snippet children({ payload })}
				<span data-testid="payload">{payload ?? "No payload"}</span>
				<Dialog.Portal>
					<Dialog.Popup>
						Dialog Content
						<button type="button" onclick={() => (mounted = false)}>Unmount root</button>
					</Dialog.Popup>
				</Dialog.Portal>
			{/snippet}
		</Dialog.Root>
	{/if}
</div>
