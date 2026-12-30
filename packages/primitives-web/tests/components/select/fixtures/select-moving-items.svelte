<!-- A select whose items the app adds, takes away and puts in another order while it is open. -->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";

	let {
		names,
		value,
		log = [],
	}: { names: string[]; value?: string | undefined; log?: string[] } = $props();
</script>

<Select.Root defaultValue={value} onValueChange={(next) => void log.push(String(next))}>
	<Select.Trigger><Select.Value /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				{#each names as name (name)}
					<Select.Item value={name}><Select.ItemText>{name}</Select.ItemText></Select.Item>
				{/each}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
