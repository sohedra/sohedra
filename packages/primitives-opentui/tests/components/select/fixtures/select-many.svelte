<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { log = [], count }: { log?: string[]; count: number } = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	{#each { length: count }, index (index)}
		<Select.Root onValueChange={(value) => void log.push(`${index}:${value}`)}>
			<Select.Trigger id={`trigger ${index}`}><Select.Value placeholder="Any" /></Select.Trigger>
			<Select.Portal>
				<Select.Positioner>
					<Select.Popup id={`popup ${index}`}>
						{#each ["Name", "Size"] as name (name)}
							<Select.Item value={name}><Select.ItemText>{name}</Select.ItemText></Select.Item>
						{/each}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	{/each}
</box>
