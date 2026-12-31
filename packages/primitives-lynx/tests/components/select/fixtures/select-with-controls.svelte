<script lang="ts">
	import {
		Combobox,
		Menu,
		NumberField,
		Radio,
		RadioGroup,
		Select,
		Slider,
		Toggle,
		ToggleGroup,
	} from "../../../../src/index.js";

	let { log = [], hasSearch = false }: { log?: string[]; hasSearch?: boolean } = $props();

	const tell = (name: string) => (open: boolean, details: { reason: string }) => {
		log.push(`${name} ${open ? "open" : "close"} ${details.reason}`);
	};
</script>

{#snippet sort()}
	<Select.Root onOpenChange={tell("sort")}>
		<Select.Trigger data-testid="sort"><Select.Value placeholder="Sort" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup data-testid="sort popup">
					{#if hasSearch}<Select.Input data-testid="sort search" />{/if}
					<Select.Item value="name" label="Name" data-testid="Name"><text>Name</text></Select.Item>
					<Select.Item value="size" label="Size" data-testid="Size"><text>Size</text></Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<view data-testid="page">
	<Select.Root defaultOpen onOpenChange={tell("fruit")}>
		<Select.Trigger data-testid="trigger"><Select.Value placeholder="Fruit" /></Select.Trigger>
		<Select.Portal>
			<Select.Positioner>
				<Select.Popup data-testid="popup">
					{#if hasSearch}
						<Select.FilterProvider>{@render sort()}</Select.FilterProvider>
					{:else}
						{@render sort()}
					{/if}
					<Menu.Root onOpenChange={tell("menu")}>
						<Menu.Trigger data-testid="menu"><text>More</text></Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item data-testid="Copy" label="Copy"><text>Copy</text></Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<Combobox.Root items={["Kilo", "Pound"]} onOpenChange={tell("combobox")}>
						<Combobox.Input data-testid="combobox" />
						<Combobox.Portal>
							<Combobox.Positioner>
								<Combobox.Popup data-testid="combobox popup">
									<Combobox.List>
										<Combobox.Collection>
											{#snippet children(unit: string)}
												<Combobox.Item value={unit} data-testid={unit}>
													<text>{unit}</text>
												</Combobox.Item>
											{/snippet}
										</Combobox.Collection>
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
					<NumberField.Root
						defaultValue={5}
						onValueChange={(value) => void log.push(`amount ${value}`)}
					>
						<NumberField.Input data-testid="amount" />
					</NumberField.Root>
					<Slider.Root
						defaultValue={5}
						onValueChange={(value) => void log.push(`price ${String(value)}`)}
					>
						<Slider.Control><Slider.Thumb data-testid="price" /></Slider.Control>
					</Slider.Root>
					<RadioGroup
						defaultValue="ripe"
						onValueChange={(value) => void log.push(`state ${String(value)}`)}
					>
						<Radio.Root value="ripe" data-testid="ripe" />
						<Radio.Root value="green" data-testid="green" />
					</RadioGroup>
					<ToggleGroup>
						<Toggle value="new" data-testid="new"><text>New</text></Toggle>
						<Toggle value="old" data-testid="old"><text>Old</text></Toggle>
					</ToggleGroup>
					<Select.Item value="apple" label="Apple" data-testid="Apple">
						<text>Apple</text>
					</Select.Item>
					<Select.Item value="7up" label="7 Up" data-testid="7 Up"><text>7 Up</text></Select.Item>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</view>
