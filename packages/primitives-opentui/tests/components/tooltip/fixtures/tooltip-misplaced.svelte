<script lang="ts">
	import type { Component } from "svelte";

	import { Tooltip } from "../../../../src/index.js";

	let { part, inRoot = false }: { log?: string[]; part: unknown; inRoot?: boolean } = $props();
	// Boundary: a part is a component whatever its props.
	const Part = $derived(part as Component);
</script>

{#if inRoot}
	<Tooltip.Root defaultOpen><Part /></Tooltip.Root>
{:else}
	<Part />
{/if}
