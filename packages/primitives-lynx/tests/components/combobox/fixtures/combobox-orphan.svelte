<script lang="ts">
	import type { Component } from "svelte";

	import { Combobox } from "../../../../src/index.js";

	type PartName = Exclude<
		keyof typeof Combobox,
		"useFilter" | "useFilteredItems" | "createItems" | "Root"
	>;

	let { part, isInRoot = false }: { part: PartName; isInRoot?: boolean } = $props();

	// Boundary: a part takes other props than the next one, and none is needed here.
	const Part = $derived(Combobox[part] as Component);
</script>

{#if isInRoot}
	<Combobox.Root defaultOpen><Part /></Combobox.Root>
{:else}
	<Part />
{/if}
