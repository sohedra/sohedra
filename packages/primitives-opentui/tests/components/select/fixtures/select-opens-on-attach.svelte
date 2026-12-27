<script lang="ts">
	import { Select } from "../../../../src/index.js";

	let { log: _log }: { log?: string[] } = $props();
	let open = $state(false);
</script>

<Select.Root bind:open>
	<text {@attach () => void (open = true)}>Choose one here</text>
	<Select.Trigger id="trigger"><Select.Value placeholder="Pick one" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup id="popup">
				<Select.Item value="apple"><Select.ItemText>Apple</Select.ItemText></Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
