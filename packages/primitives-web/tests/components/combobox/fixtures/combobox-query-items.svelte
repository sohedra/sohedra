<!--
  The `App` of the direct item registration case: an open, auto-highlighting combobox
  without `items` whose rendered items follow the query (only "cherry" while it is non-empty).
-->
<script lang="ts">
	import type { ComboboxRootHighlightEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		onItemHighlighted,
	}: { onItemHighlighted: (item: unknown, details: ComboboxRootHighlightEventDetails) => void } =
		$props();

	let query = $state("");
	const visibleItems = $derived(query ? ["cherry"] : ["apple", "banana", "cherry"]);
</script>

<Combobox.Root
	onInputValueChange={(next) => (query = next)}
	defaultValue="banana"
	defaultOpen
	autoHighlight
	{onItemHighlighted}
>
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.Input data-testid="input" />
				<Combobox.List>
					{#each visibleItems as item (item)}
						<Combobox.Item value={item}>{item}</Combobox.Item>
					{/each}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
