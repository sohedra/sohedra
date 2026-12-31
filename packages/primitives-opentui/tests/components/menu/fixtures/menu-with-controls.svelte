<script lang="ts">
	import {
		Input,
		Menu,
		type MenuPopupProps,
		NumberField,
		OTPField,
		Select,
		Toggle,
		ToggleGroup,
	} from "../../../../src/index.js";

	let {
		log = [],
		filterable = false,
		multiple = false,
		popup = {},
	}: {
		log?: string[];
		/** Whether the menu has a text field that filters its items. */
		filterable?: boolean;
		/** Whether the select takes several values. */
		multiple?: boolean;
		popup?: Partial<MenuPopupProps>;
	} = $props();
</script>

{#snippet menu()}
	<Menu.Root>
		<Menu.Trigger id="trigger"><text>View</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup id="popup" {...popup}>
					{#if filterable}
						<Menu.Input id="query" width={8} />
					{/if}
					<ToggleGroup orientation="vertical">
						<Toggle id="new" value="new"><text>New</text></Toggle>
						<Toggle id="old" value="old"><text>Old</text></Toggle>
					</ToggleGroup>
					<NumberField.Root defaultValue={5}>
						<NumberField.Input id="amount" width={4} />
					</NumberField.Root>
					<OTPField.Root id="code" flexDirection="row" length={3} validationType="alphanumeric">
						<OTPField.Input id="first" />
						<OTPField.Input id="second" />
						<OTPField.Input id="third" />
					</OTPField.Root>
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
						<Menu.Item id={`item ${name}`} onPress={() => void log.push(name)}>
							<text>{name}</text>
						</Menu.Item>
					{/each}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if filterable}
	<Menu.FilterProvider>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
