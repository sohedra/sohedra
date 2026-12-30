<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { open = $bindable(false), log = [] }: { open?: boolean; log?: string[] } = $props();

	$effect(() => {
		if (open) {
			open = false;
		}
	});
</script>

<Select.Root bind:open onOpenChangeComplete={(next) => void log.push(`complete:${next}`)}>
	<Select.Trigger id="trigger"><Select.Value placeholder="Sold out" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup id="popup">
				<Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
