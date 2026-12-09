<!--
  @component
  Renders filtered list items. Doesn't render its own HTML element.

  If rendering a flat list, pass a snippet to `children`, which receives each item. If rendering
  a grouped list, pass the group's items to `items` on `Combobox.Group`.
-->
<script lang="ts" generics="Item = unknown">
	import { ComboboxGroupContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxCollectionProps } from "./combobox-types.js";

	// 1. Props
	let { children }: ComboboxCollectionProps<Item> = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Collection");
	const group = ComboboxGroupContext.getOr(null);

	// 4. Own wiring
	const items: readonly unknown[] = $derived(group?.items ?? combobox.items.filteredItems ?? []);

	// The context can't carry the root's item type: the snippet's own annotation states it.
	const asItem = (item: unknown) => item as Item;
</script>

<!-- Items may repeat or be primitives: each renders at its position. -->
{#each items as item, index (index)}{@render children(asItem(item), index)}{/each}
