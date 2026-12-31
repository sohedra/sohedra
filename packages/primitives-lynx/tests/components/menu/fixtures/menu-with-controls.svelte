<script lang="ts">
	import {
		Button,
		Combobox,
		Input,
		Menu,
		NumberField,
		OTPField,
		Radio,
		RadioGroup,
		Select,
		Slider,
		Toggle,
		ToggleGroup,
	} from "../../../../src/index.js";

	let {
		log = [],
		filterable = false,
	}: {
		log?: string[];
		/** Whether the menu has a text field that filters its items. */
		filterable?: boolean;
	} = $props();

	const tell = (name: string) => (open: boolean, details: { reason: string }) => {
		log.push(`${name} ${open ? "open" : "close"} ${details.reason}`);
	};
</script>

{#snippet menu()}
	<Menu.Root defaultOpen onOpenChange={tell("view")}>
		<Menu.Trigger data-testid="trigger"><text>View</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup class="popup" data-testid="popup">
					{#if filterable}
						<Menu.Input data-testid="query" />
					{/if}
					<Select.Root
						onOpenChange={tell("sort")}
						onValueChange={(value: string | null) => void log.push(`sort ${value}`)}
					>
						<Select.Trigger data-testid="sort"><Select.Value placeholder="Sort" /></Select.Trigger>
						<Select.Portal>
							<Select.Positioner>
								<Select.Popup data-testid="sort popup">
									<Select.Item value="name" label="Name" data-testid="Name">
										<text>Name</text>
									</Select.Item>
									<Select.Item value="latest" label="Latest"><text>Latest</text></Select.Item>
								</Select.Popup>
							</Select.Positioner>
						</Select.Portal>
					</Select.Root>
					<Menu.Root onOpenChange={tell("more")}>
						<Menu.Trigger data-testid="more"><text>More</text></Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup data-testid="more popup">
									<Menu.Item class="item" data-testid="Copy" label="Copy">
										<text>Copy</text>
									</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
					<Combobox.Root items={["Kilo", "Pound"]} onOpenChange={tell("unit")}>
						<Combobox.Input data-testid="unit" />
						<Combobox.Portal>
							<Combobox.Positioner>
								<Combobox.Popup>
									<Combobox.List>
										<Combobox.Collection>
											{#snippet children(unit: string)}
												<Combobox.Item value={unit}><text>{unit}</text></Combobox.Item>
											{/snippet}
										</Combobox.Collection>
									</Combobox.List>
								</Combobox.Popup>
							</Combobox.Positioner>
						</Combobox.Portal>
					</Combobox.Root>
					<Input data-testid="title" />
					<input data-testid="own" />
					<OTPField.Root length={2} data-testid="code">
						{#each [0, 1] as slot (slot)}<OTPField.Input />{/each}
					</OTPField.Root>
					<NumberField.Root
						defaultValue={5}
						onValueChange={(value) => void log.push(`columns ${value}`)}
					>
						<NumberField.Input data-testid="columns" />
					</NumberField.Root>
					<Slider.Root
						defaultValue={5}
						onValueChange={(value) => void log.push(`zoom ${String(value)}`)}
					>
						<Slider.Control><Slider.Thumb data-testid="zoom" /></Slider.Control>
					</Slider.Root>
					<RadioGroup
						defaultValue="left"
						onValueChange={(value) => void log.push(`side ${String(value)}`)}
					>
						<Radio.Root value="left" data-testid="left" />
						<Radio.Root value="right" data-testid="right" />
					</RadioGroup>
					<ToggleGroup>
						<Toggle value="grid" data-testid="grid"><text>Grid</text></Toggle>
						<Toggle value="rows" data-testid="rows"><text>Rows</text></Toggle>
					</ToggleGroup>
					<Button data-testid="reset" ontap={() => void log.push("reset")}>
						<text>Reset</text>
					</Button>
					<Menu.Item class="item" label="Apply" data-testid="Apply"><text>Apply</text></Menu.Item>
					<Menu.Item class="item" label="Last" data-testid="Last">
						<text>Last</text>
						<Input data-testid="days" />
					</Menu.Item>
					<Menu.Item class="item" label="7 days" data-testid="7 days">
						<text>7 days</text>
					</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<scroll-view data-testid="page" class="page">
	{#if filterable}
		<Menu.FilterProvider onValueChange={(query) => void log.push(`query ${query}`)}>
			{@render menu()}
		</Menu.FilterProvider>
	{:else}
		{@render menu()}
	{/if}
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.popup {
			background-color: white;
		}
		.item {
			height: 44px;
		}
	}
</style>
