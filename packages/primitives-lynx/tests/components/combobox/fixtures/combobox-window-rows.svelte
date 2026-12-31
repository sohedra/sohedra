<script lang="ts">
	import { Combobox } from "../../../../src/index.js";

	let { first }: { first: number } = $props();

	const rows = Combobox.useFilteredItems<string>();
	const drawn = $derived(rows.current.slice(first, first + 5));
</script>

{#each drawn as row, index (row)}
	<Combobox.Item class="item" value={row} index={first + index} data-testid={row}>
		<text>{row}</text>
	</Combobox.Item>
{/each}
