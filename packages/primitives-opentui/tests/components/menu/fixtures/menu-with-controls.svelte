<script lang="ts">
	import { Input, Menu, NumberField, Toggle, ToggleGroup } from "../../../../src/index.js";

	let { log = [] }: { log?: string[] } = $props();
</script>

<Menu.Root>
	<Menu.Trigger id="trigger"><text>View</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup id="popup">
				<ToggleGroup orientation="vertical">
					<Toggle id="new" value="new"><text>New</text></Toggle>
					<Toggle id="old" value="old"><text>Old</text></Toggle>
				</ToggleGroup>
				<NumberField.Root defaultValue={5}>
					<NumberField.Input id="amount" width={4} />
				</NumberField.Root>
				<Input id="name" width={8} />
				{#each ["Name", "Size", "Until"] as name (name)}
					<Menu.Item id={`item ${name}`} onPress={() => void log.push(name)}
						><text>{name}</text></Menu.Item
					>
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
