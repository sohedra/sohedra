<!-- A handle-backed Root that renders its payload, mounted while `mounted`. -->
<script lang="ts">
	import type { DialogHandle } from "#lib/components/dialog/dialog-types.js";
	import { Dialog } from "#lib/components/dialog/index.js";

	let { handle, mounted = true }: { handle: DialogHandle<number>; mounted?: boolean } = $props();
</script>

{#if mounted}
	<Dialog.Root {handle}>
		{#snippet children({ payload })}
			<span data-testid="payload">{payload ?? "No payload"}</span>
		{/snippet}
	</Dialog.Root>
{/if}
