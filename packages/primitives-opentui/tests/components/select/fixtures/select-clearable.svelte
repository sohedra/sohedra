<script lang="ts">
	import { Button, Select } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();

	let value: string | null = $state("gala");

	function clear() {
		value = null;
		log.push("cleared");
	}
</script>

<box id="page" width="100%" height="100%" alignItems="flex-start">
	<Select.Root bind:value onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}>
		<Select.Trigger id="trigger" flexDirection="row" paddingRight={2}>
			<Select.Value placeholder="Any" />
			<Button id="clear" marginLeft={1} onPress={clear}><text>[x]</text></Button>
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner align="start">
				<Select.Popup id="popup">
					{#each ["gala", "fuji"] as name (name)}
						<Select.Item id={`item ${name}`} value={name}><text>{name}</text></Select.Item>
					{/each}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</box>
