<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
	const fruit = { apple: "Apple", banana: "Banana" };
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root
		items={fruit}
		onValueChange={(value, { reason }) => void log.push(`${JSON.stringify(value)}:${reason}`)}
		onOpenChange={(open, { reason }) => {
			if (!open) {
				log.push(`${open}:${reason}`);
			}
		}}
	>
		<Select.Trigger id="trigger"><Select.Value placeholder="Pick one" /></Select.Trigger>
		<Select.Positioner id="positioner">
			{#each Object.entries(fruit) as [value, label] (value)}
				<Select.Item id={`item ${label}`} {value}>
					<Select.ItemText>{label}</Select.ItemText>
				</Select.Item>
			{/each}
		</Select.Positioner>
	</Select.Root>
</box>
