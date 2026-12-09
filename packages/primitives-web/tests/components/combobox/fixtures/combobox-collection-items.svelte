<!--
  The Collection trees: an open combobox (`items`) whose List renders a Combobox.Collection
  of items (`data-testid="item-<item>"`) after an Input, or, with `inGroup`, without an Input a
  Collection of `<span>`s inside a Combobox.Group (`data-testid="group"`) given no items.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let { items, inGroup = false }: { items?: string[]; inGroup?: boolean } = $props();
</script>

<Combobox.Root {items} defaultOpen>
	{#if !inGroup}<Combobox.Input />{/if}
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					{#if inGroup}
						<Combobox.Group data-testid="group">
							<Combobox.Collection>
								{#snippet children(item: unknown)}<span>{item}</span>{/snippet}
							</Combobox.Collection>
						</Combobox.Group>
					{:else}
						<Combobox.Collection>
							{#snippet children(item: unknown)}
								<Combobox.Item value={item} data-testid="item-{item}">{item}</Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					{/if}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
