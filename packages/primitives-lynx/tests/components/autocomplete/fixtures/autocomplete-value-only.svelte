<script lang="ts">
	import { Autocomplete } from "../../../../src/index.js";

	let { isOrphan = false }: { isOrphan?: boolean } = $props();
</script>

{#if isOrphan}
	<Autocomplete.Value />
{:else}
	<Autocomplete.Root defaultValue="docs">
		<Autocomplete.Value class="tag" data-testid="value" />
		<Autocomplete.Value>
			{#snippet children(tag)}<text data-testid="own">#{tag}</text>{/snippet}
		</Autocomplete.Value>
	</Autocomplete.Root>
{/if}
