<!--
  The `App` of the recreated value case: a combobox of object items whose controlled value
  is a new `{ id: 2 }` object on every render (each press of `force` renders it again), compared
  by id.
-->
<script lang="ts">
	import type { ComboboxRootHighlightEventDetails } from "#lib/components/combobox/combobox-types.js";
	import { Combobox } from "#lib/components/combobox/index.js";

	type Fruit = { id: number; label: string };

	let {
		onItemHighlighted,
	}: { onItemHighlighted: (item: unknown, details: ComboboxRootHighlightEventDetails) => void } =
		$props();

	const apple = { id: 1, label: "apple" };
	const banana = { id: 2, label: "banana" };
	const cherry = { id: 3, label: "cherry" };
	const isItemEqualToValue = (a: Fruit, b: Fruit) => a.id === b.id;

	let renders = $state(0);
	// Recreate the controlled value object identity on each render (same id).
	const value = $derived.by(() => {
		void renders;
		return { id: 2, label: "banana" };
	});
</script>

<div>
	<Combobox.Root
		bind:value={() => value, () => {}}
		{isItemEqualToValue}
		{onItemHighlighted}
		itemToStringLabel={(v: Fruit) => v.label}
	>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Item value={apple}>apple</Combobox.Item>
						<Combobox.Item value={banana}>banana</Combobox.Item>
						<Combobox.Item value={cherry}>cherry</Combobox.Item>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
	<button type="button" data-testid="force" onclick={() => (renders += 1)}>force</button>
</div>
