<!-- An open combobox whose `items` and `filteredItems` are the same list, calling `onRender(item)` each time the List renders an item: what a render count reads. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let { items, onRender }: { items: string[]; onRender: (item: string) => string } = $props();
</script>

<Combobox.Root {items} filteredItems={items} defaultOpen>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{onRender(item)}{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
