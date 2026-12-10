<!--
  The `App` of the absent selected item case: an open, auto-highlighting combobox without
  `items` whose rendered items follow its bound query ("apple" while it is non-empty) and a
  button that removes the selected "banana" from the unfiltered list.
-->
<script lang="ts">
	import type { ComboboxRootHighlightEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";

	let {
		onItemHighlighted,
	}: { onItemHighlighted: (item: unknown, details: ComboboxRootHighlightEventDetails) => void } =
		$props();

	let inputValue = $state("");
	let includeSelected = $state(true);
	const visibleItems = $derived(
		inputValue ? ["apple"] : includeSelected ? ["apple", "banana", "cherry"] : ["apple", "cherry"],
	);
</script>

<Combobox.Root bind:inputValue defaultValue="banana" defaultOpen autoHighlight {onItemHighlighted}>
	<IndexProbe />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.Input data-testid="input" />
				<button type="button" onclick={() => (includeSelected = false)}>
					Remove selected item
				</button>
				<Combobox.List>
					{#each visibleItems as item (item)}
						<Combobox.Item value={item}>{item}</Combobox.Item>
					{/each}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
