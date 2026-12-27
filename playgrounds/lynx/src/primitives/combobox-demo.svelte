<script lang="ts">
	import { Combobox } from "@sohedra/primitives-lynx/combobox";

	const cities = [
		"Amsterdam",
		"Ankara",
		"Athens",
		"Belgrade",
		"Berlin",
		"Bogotá",
		"Bologna",
		"Brussels",
		"Bucharest",
		"Budapest",
		"Dublin",
		"Helsinki",
		"Istanbul",
		"Kraków",
		"Lisbon",
		"Łódź",
		"Madrid",
		"Málaga",
		"Oslo",
		"Paris",
		"Prague",
		"Rome",
		"São Paulo",
		"Zürich",
	];
	let city: string | null | undefined = $state();
	let home: string | null | undefined = $state("Istanbul");
</script>

{#snippet list()}
	<Combobox.Empty><text class="combobox-empty">No city by that name</text></Combobox.Empty>
	<Combobox.List>
		<Combobox.Collection>
			{#snippet children(name: string)}
				<Combobox.Item value={name} class="combobox-item">
					<text>{name}</text>
					<Combobox.ItemIndicator><text>✓</text></Combobox.ItemIndicator>
				</Combobox.Item>
			{/snippet}
		</Combobox.Collection>
	</Combobox.List>
{/snippet}

<text>City: {city ?? "none"}, home: {home ?? "none"}</text>
<Combobox.Root items={cities} autoHighlight bind:value={city}>
	<Combobox.InputGroup class="combobox-group">
		<Combobox.Input placeholder="Type a city" class="combobox-input" />
		<Combobox.Clear class="combobox-button" />
		<Combobox.Trigger class="combobox-button"><Combobox.Icon /></Combobox.Trigger>
	</Combobox.InputGroup>
	<Combobox.Portal>
		<Combobox.Positioner sideOffset={6}>
			<Combobox.Popup class="combobox-popup">{@render list()}</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>

<Combobox.Root items={cities} bind:value={home}>
	<Combobox.Trigger class="combobox-group">
		<Combobox.Value placeholder="Pick a city" />
		<Combobox.Icon />
	</Combobox.Trigger>
	<Combobox.Portal>
		<Combobox.Positioner sideOffset={6}>
			<Combobox.Popup class="combobox-popup">
				<Combobox.Input placeholder="Search" class="combobox-search" />
				{@render list()}
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>

<Combobox.Root items={cities} multiple defaultValue={["Oslo", "Rome"]}>
	<Combobox.InputGroup
		><Combobox.Chips class="combobox-chips">
			<Combobox.Value>
				{#snippet children(value: unknown)}
					{#each value as string[] as name (name)}
						<Combobox.Chip class="combobox-chip">
							<text>{name}</text>
							<Combobox.ChipRemove class="combobox-remove"><text>×</text></Combobox.ChipRemove>
						</Combobox.Chip>
					{/each}
				{/snippet}
			</Combobox.Value>
			<Combobox.Input placeholder="Add a city" class="combobox-add" />
		</Combobox.Chips></Combobox.InputGroup
	>
	<Combobox.Portal>
		<Combobox.Positioner sideOffset={6}>
			<Combobox.Popup class="combobox-popup">{@render list()}</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>

<style>
	:global(.combobox-group) {
		display: flex;
		flex-direction: row;
		align-items: center;
		justify-content: space-between;
		margin-top: 12px;
		padding: 0 12px;
		height: 48px;
		border-radius: 8px;
		background-color: #f5f5f5;
		border: 1px solid #d4d4d4;
	}
	:global(.combobox-input) {
		flex: 1;
		height: 46px;
	}
	:global(.combobox-button) {
		padding: 12px 8px;
	}
	:global(.combobox-chips) {
		display: flex;
		flex-direction: row;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px;
		margin-top: 12px;
		padding: 6px;
		border-radius: 8px;
		background-color: #f5f5f5;
		border: 1px solid #d4d4d4;
	}
	:global(.combobox-chip) {
		display: flex;
		flex-direction: row;
		align-items: center;
		padding-left: 10px;
		border-radius: 6px;
		background-color: #e0f2fe;
	}
	:global(.combobox-remove) {
		padding: 8px 10px;
	}
	:global(.combobox-add) {
		width: 120px;
		height: 36px;
	}
	:global(.combobox-search) {
		height: 44px;
		padding: 0 20px;
	}
	:global(.combobox-popup) {
		width: var(--anchor-width);
		padding: 6px 0;
		border-radius: 12px;
		background-color: #ffffff;
		border: 1px solid #d4d4d4;
	}
	:global(.combobox-item) {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		padding: 12px 20px;
	}
	:global(.combobox-item.ui-highlighted) {
		background-color: #e0f2fe;
	}
	:global(.combobox-empty) {
		padding: 12px 20px;
	}
</style>
