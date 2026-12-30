<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { names = ["Beet", "Carrot"] }: { log?: string[]; names?: string[] } = $props();
</script>

{#snippet item(name: string)}
	<Select.Item id={`item ${name}`} value={name} flexDirection="row">
		<Select.ItemText>{name}</Select.ItemText>
		<Select.ItemIndicator marginLeft={1}><text>✓</text></Select.ItemIndicator>
	</Select.Item>
{/snippet}

<Select.Root bind:open={() => true, () => {}} defaultValue="Beet">
	<Select.Trigger id="trigger"><Select.Value /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup id="popup">
				<Select.Group>
					<Select.GroupLabel><text>Vegetables</text></Select.GroupLabel>
					{#each names as name (name)}{@render item(name)}{/each}
				</Select.Group>
				<Select.Group>
					<Select.GroupLabel><text>Fruit</text></Select.GroupLabel>
					{@render item("Plum")}
				</Select.Group>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
