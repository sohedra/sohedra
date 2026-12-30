<!-- A select with a text field above its items. -->
<script lang="ts">
	import { Input } from "#lib/components/input/index.js";
	import { Select } from "#lib/components/select/index.js";
</script>

<Select.Root>
	<Select.Trigger><Select.Value placeholder="Any" /></Select.Trigger>
	<Select.Portal>
		<Select.Positioner>
			<Select.Popup>
				<Input data-testid="note" />
				<Select.Item value="apply"><Select.ItemText>Apply</Select.ItemText></Select.Item>
				<Select.Item value="last"><Select.ItemText>Last</Select.ItemText></Select.Item>
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
