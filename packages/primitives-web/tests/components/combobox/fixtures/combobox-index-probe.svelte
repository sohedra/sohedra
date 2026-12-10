<!--
  The `SelectedIndexProbe` and `ActiveIndexProbe`: the enclosing combobox's selected and
  highlighted indices as text (`null` for none), and with `withClear` its
  `ClearActiveIndexButton`, which clears the highlight through the store.
-->
<script lang="ts">
	import { ComboboxRootContext } from "#lib/components/combobox/combobox-context.js";

	let { withClear = false }: { withClear?: boolean } = $props();

	const store = ComboboxRootContext.get("StoreProbe");
</script>

<div data-testid="selected-index">
	{store.selectedIndex === null ? "null" : `${store.selectedIndex}`}
</div>
<div data-testid="active-index">{store.activeIndex === null ? "null" : `${store.activeIndex}`}</div>
{#if withClear}
	<button type="button" onclick={() => store.setIndices({ activeIndex: null })}>
		Clear highlight
	</button>
{/if}
