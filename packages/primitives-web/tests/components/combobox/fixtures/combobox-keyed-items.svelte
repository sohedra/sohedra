<!-- The root's filtered items rendered with React's `key={item}`: a keyed `{#each}` over `Combobox.useFilteredItems()`, so an item keeps its element when the filtered list changes… -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		children,
		from = 0,
		to,
	}: { children: Snippet<[unknown, number]>; from?: number; to?: number } = $props();

	const filtered = Combobox.useFilteredItems();
</script>

{#each filtered.current.slice(from, to) as item, index (item)}{@render children(item, index)}{/each}
