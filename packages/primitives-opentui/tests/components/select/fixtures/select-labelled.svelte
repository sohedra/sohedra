<script lang="ts">
	import { Button, Select } from "../../../../src/index.js";

	let { log = [], disabled = false }: { log?: string[]; disabled?: boolean } = $props();
</script>

<box width="100%" height="100%" alignItems="flex-start">
	<Select.Root {disabled}>
		<Select.Label id="label" flexDirection="row" gap={1}>
			<text>Sort by</text>
			<Button id="help" onPress={() => void log.push("pressed:help")}><text>?</text></Button>
			<Button id="off" disabled><text>-</text></Button>
		</Select.Label>
		<Select.Trigger id="trigger"><Select.Value placeholder="Any" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup id="popup">
					<Select.Item value="name"><Select.ItemText>Name</Select.ItemText></Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</box>
