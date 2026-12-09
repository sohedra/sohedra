<!--
  The `ListRefProbe` tree: a virtualized combobox of `items` rendering the filtered items
  from index 2 to 4 (`WindowedItems`, keyed-items.svelte, without `index`), with a store probe (store-probe.svelte)
  that hands the test the store, whose `collection.elements` is the `listRef`.
-->
<script lang="ts">
	import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

	import { Combobox } from "#lib/components/combobox/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import KeyedItems from "./combobox-keyed-items.svelte";
	import StoreProbe from "./combobox-store-probe.svelte";

	let { items, onStore }: { items: string[]; onStore: (store: ComboboxStore<WebTypes>) => void } =
		$props();
</script>

<Combobox.Root {items} virtualized>
	<Combobox.Input data-testid="input" />
	<StoreProbe {onStore} />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<KeyedItems from={2} to={4}>
						{#snippet children(item: unknown)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</KeyedItems>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
