<!--
  A detached trigger and a handle-backed Root that is unmounted and remounted in the other mode:
  `open` with `triggerId` (controlled) or uncontrolled.
-->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	type Mode = "controlled" | "unmounted" | "uncontrolled";

	let {
		handle,
		initialMode,
		remountMode,
	}: { handle: DialogHandle; initialMode: Mode; remountMode: Mode } = $props();

	// svelte-ignore state_referenced_locally
	let mode: Mode = $state(initialMode);
</script>

<div>
	<Dialog.Trigger {handle} id="trigger">Trigger</Dialog.Trigger>
	<button type="button" onclick={() => (mode = "unmounted")}>Unmount root</button>
	{#if mode === "unmounted"}
		<button type="button" onclick={() => (mode = remountMode)}>
			{remountMode === "controlled" ? "Remount controlled root" : "Remount uncontrolled root"}
		</button>
	{/if}
	{#if mode === "controlled"}
		<Dialog.Root {handle} open triggerId="trigger">
			<Dialog.Portal>
				<Dialog.Popup>
					Dialog Content
					<button type="button" onclick={() => (mode = "unmounted")}>Unmount root</button>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	{#if mode === "uncontrolled"}
		<Dialog.Root {handle}>
			<Dialog.Portal>
				<Dialog.Popup>Dialog Content</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
</div>
