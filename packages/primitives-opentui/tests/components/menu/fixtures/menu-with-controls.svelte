<script lang="ts">
	import {
		Input,
		Menu,
		type MenuPopupProps,
		NumberField,
		Select,
		Toggle,
		ToggleGroup,
	} from "../../../../src/index.js";

	let {
		log = [],
		multiple = false,
		popup = {},
	}: {
		log?: string[];
		/** Whether the select takes several values. */
		multiple?: boolean;
		popup?: Partial<MenuPopupProps>;
	} = $props();
</script>

<Menu.Root>
	<Menu.Trigger id="trigger"><text>View</text></Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup id="popup" {...popup}>
				<ToggleGroup orientation="vertical">
					<Toggle id="new" value="new"><text>New</text></Toggle>
					<Toggle id="old" value="old"><text>Old</text></Toggle>
				</ToggleGroup>
				<NumberField.Root defaultValue={5}>
					<NumberField.Input id="amount" width={4} />
				</NumberField.Root>
				<Input id="name" width={8} />
				<Select.Root {multiple}>
					<Select.Trigger id="unit"><Select.Value placeholder="Any" /></Select.Trigger>
					<Select.Portal>
						<Select.Positioner>
							<Select.Popup id="units">
								<Select.Item value="nano"><text>nano</text></Select.Item>
							</Select.Popup>
						</Select.Positioner>
					</Select.Portal>
				</Select.Root>
				{#each ["Name", "Size", "Until"] as name (name)}
					<Menu.Item id={`item ${name}`} onPress={() => void log.push(name)}
						><text>{name}</text></Menu.Item
					>
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
