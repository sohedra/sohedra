<script lang="ts">
	import { Select } from "../../../../src/index.js";

	type Item = { id: string };

	let {
		log = [],
		ids = ["a", "b", "c"],
		value = $bindable(),
		multiple = false,
	}: {
		log?: string[];
		ids?: string[];
		value?: Item | Item[] | null;
		multiple?: boolean;
	} = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root
		bind:value
		{multiple}
		isItemEqualToValue={(item: Item, chosen: Item) => item.id === chosen.id}
		itemToStringLabel={(item: Item) => item.id}
		onValueChange={(next, { reason }) => void log.push(`${JSON.stringify(next)}:${reason}`)}
	>
		<Select.Trigger id="trigger"><Select.Value placeholder="Pick" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup id="popup">
					{#each ids as id (id)}
						<Select.Item id={`item ${id}`} value={{ id }} flexDirection="row">
							{#snippet children({ state })}
								<text>{state.highlighted ? "›" : " "}</text>
								<Select.ItemText>{id}</Select.ItemText>
								<Select.ItemIndicator><text>✓</text></Select.ItemIndicator>
							{/snippet}
						</Select.Item>
					{/each}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</box>
