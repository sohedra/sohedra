<!--
  The `Suspense integration` tree: a `<svelte:boundary>` (React's Suspense) outside an open
  Dialog.Root whose popup awaits `promise` (React's lazy component). The boundary's `pending`
  snippet is the Suspense fallback.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";

	let { promise }: { promise: Promise<string> } = $props();
</script>

<svelte:boundary>
	<Dialog.Root open>
		<Dialog.Portal>
			<Dialog.Popup>
				<p>{await promise}</p>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
	{#snippet pending()}Loading…{/snippet}
</svelte:boundary>
