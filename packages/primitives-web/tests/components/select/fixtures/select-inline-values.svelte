<!--
  A select whose items take inline object values, `value={{ id }}`: each read of the prop makes a
  new object, as an app's inline values do, so only `isItemEqualToValue` matches them. The demo
  passes its items' values as given. The app holds `value`, which the select writes back.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	type Item = { id: string };

	let {
		ids = ["a", "b", "c"],
		value = $bindable(),
		multiple = false,
		style,
		onValueChange,
	}: {
		/** Each item's id, also its label. */
		ids?: string[];
		value?: Item | Item[] | null;
		multiple?: boolean;
		/** The style of the block around the select, for its place on the page. */
		style?: string;
		onValueChange?: (value: unknown) => void;
	} = $props();
</script>

<div {style}>
	<Select.Root
		bind:value
		{multiple}
		{onValueChange}
		isItemEqualToValue={(item: Item, selected: Item) => item.id === selected.id}
		itemToStringLabel={(item: Item) => item.id}
	>
		<Select.Trigger data-testid="trigger" style="width: 160px; height: 36px">
			<Select.Value />
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner data-testid="positioner">
				<Select.Popup style="max-height: none; min-height: 100px">
					{#each ids as id (id)}
						<Select.Item value={{ id }}><Select.ItemText>{id}</Select.ItemText></Select.Item>
					{/each}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</div>
