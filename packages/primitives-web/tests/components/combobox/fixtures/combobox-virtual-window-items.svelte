<!--
  The `VirtualizedItems`: ten of the root's filtered items from `windowStart`, each with
  its index; a filtered list shorter than `total` moves the window back to the start.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		windowStart,
		setWindowStart,
		total,
	}: { windowStart: number; setWindowStart: (start: number) => void; total: number } = $props();

	const filteredItems = Combobox.useFilteredItems<string>();
	const visible = $derived(filteredItems.current.slice(windowStart, windowStart + 10));

	// The `useEffect` on the filtered length: a state update of the test's owner.
	$effect(() => {
		if (filteredItems.current.length < total) {
			setWindowStart(0);
		}
	});
</script>

{#each visible as item, offset (item)}
	<Combobox.Item value={item} index={windowStart + offset}>{item}</Combobox.Item>
{/each}
