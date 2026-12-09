<!-- The `FilteredItemsCombobox`: items filtered outside the root (`filteredItems`) by `Combobox.useFilter({ value }).contains` over both labels, with the query and the value the App's own state… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	import KeyedItems from "./combobox-keyed-items.svelte";

	interface TestItem {
		id: number;
		label: string;
		label2: string;
	}

	const testItems: TestItem[] = [
		{ id: 1, label: "apple", label2: "one" },
		{ id: 2, label: "orange", label2: "two" },
		{ id: 3, label: "banana", label2: "three" },
	];

	function getItemLabelToFilter(item: TestItem | null) {
		return item ? `${item.label} ${item.label2}` : "";
	}

	function getItemLabelToDisplay(item: TestItem | null) {
		return item ? item.label || item.label2 : "";
	}

	let searchValue = $state("");
	let value: TestItem | null = $state(null);

	const { contains } = $derived(Combobox.useFilter({ value }));
	const filteredItems = $derived(
		testItems.filter((item) => contains(item, searchValue, getItemLabelToFilter)),
	);
</script>

<Combobox.Root
	items={testItems}
	{filteredItems}
	bind:inputValue={searchValue}
	bind:value
	itemToStringLabel={getItemLabelToDisplay}
	isItemEqualToValue={(item: TestItem | null, v: TestItem | null) => item?.id === v?.id}
>
	<Combobox.Input />
	<Combobox.Portal>
		<Combobox.Positioner sideOffset={4}>
			<Combobox.Popup>
				<Combobox.Empty>No items found.</Combobox.Empty>
				<Combobox.List>
					<KeyedItems>
						{#snippet children(item: unknown)}
							<Combobox.Item value={item}
								><Combobox.ItemIndicator />{(item as TestItem).label}</Combobox.Item
							>
						{/snippet}
					</KeyedItems>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
