<script lang="ts">
	import type { Component } from "svelte";

	import { ScrollArea } from "../../../../src/index.js";

	let { part, isInRoot = false }: { part: "Viewport" | "Content"; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(ScrollArea[part] as unknown as Component);
</script>

{#if isInRoot}
	<ScrollArea.Root><Part /></ScrollArea.Root>
{:else}
	<Part />
{/if}
