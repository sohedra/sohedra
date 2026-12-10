<!--
  An open select on "b" whose first group's items `items` and `reversed` order, beside a second
  group. The demo makes a new group for each new `groups` entry, so its items would mount again
  instead of moving inside one group.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let {
		items = ["b", "c"],
		reversed = false,
	}: {
		/** The first group's item values, each its own text. */
		items?: string[];
		/** Renders the first group's items in reverse. */
		reversed?: boolean;
	} = $props();

	const ordered = $derived(reversed ? [...items].reverse() : items);
</script>

<Select.Root bind:open={() => true, () => {}} defaultValue="b">
	<Select.Trigger><Select.Value /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Select.Group>
					<Select.GroupLabel>Group one</Select.GroupLabel>
					{#each ordered as itemValue (itemValue)}
						<Select.Item value={itemValue}
							><Select.ItemText>{itemValue}</Select.ItemText></Select.Item
						>
					{/each}
				</Select.Group>
				<Select.Group>
					<Select.GroupLabel>Group two</Select.GroupLabel>
					<Select.Item value="z"><Select.ItemText>z</Select.ItemText></Select.Item>
				</Select.Group>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
