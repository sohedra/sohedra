<script lang="ts">
	import { Select } from "@sohedra/primitives-lynx/select";

	const fruits = ["Apple", "Banana", "Cherry", "Date"].map((label) => ({ value: label, label }));
	const years = Array.from({ length: 60 }, (_, index) => {
		const label = String(1970 + index);
		return { value: label, label };
	});
	let fruit: string | null | undefined = $state();
	let toppings: string[] | null | undefined = $state([]);
</script>

{#snippet select(items: { value: string; label: string }[], root: Partial<Select.Root.Props>)}
	<Select.Root {items} {...root}>
		<Select.Trigger class="select-trigger">
			<Select.Value placeholder="Pick one" />
			<Select.Icon />
		</Select.Trigger>
		<Select.Portal>
			<Select.Backdrop style="background-color: rgba(0, 0, 0, 0.2)" />
			<Select.Positioner sideOffset={6}>
				<Select.Popup class="select-popup">
					<Select.List>
						{#each items as { value, label } (value)}
							<Select.Item {value} {label} disabled={value === "Cherry"} class="select-item">
								<Select.ItemText>{label}</Select.ItemText>
								<Select.ItemIndicator><text>✓</text></Select.ItemIndicator>
							</Select.Item>
						{/each}
					</Select.List>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<text>Fruit: {fruit ?? "none"}, toppings: {toppings?.join(", ") || "none"}</text>
{@render select(fruits, { onValueChange: (value) => (fruit = value as string) })}
{@render select(years, { defaultValue: "2012" })}
<Select.Root items={fruits} multiple bind:value={toppings}>
	<Select.Trigger class="select-trigger">
		<Select.Value placeholder="Several" />
		<Select.Icon />
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner sideOffset={6}>
			<Select.Popup class="select-popup">
				{#each fruits as { value, label } (value)}
					<Select.Item {value} {label} class="select-item">
						<Select.ItemText>{label}</Select.ItemText>
						<Select.ItemIndicator><text>✓</text></Select.ItemIndicator>
					</Select.Item>
				{/each}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
<Select.FilterProvider>
	<Select.Root items={years} defaultValue="1999">
		<Select.Trigger class="select-trigger">
			<Select.Value />
			<Select.Icon />
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner sideOffset={6}>
				<Select.Popup class="select-popup">
					<Select.Input placeholder="Search" class="select-search" />
					<Select.Empty><text class="select-item">No such year</text></Select.Empty>
					<Select.List>
						{#each years as { value, label } (value)}
							<Select.Item {value} class="select-item">
								<Select.ItemText>{label}</Select.ItemText>
								<Select.ItemIndicator><text>✓</text></Select.ItemIndicator>
							</Select.Item>
						{/each}
					</Select.List>
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
</Select.FilterProvider>

<style>
	:global(.select-trigger) {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		margin-top: 12px;
		padding: 12px;
		border-radius: 8px;
		background-color: #f5f5f5;
		border: 1px solid #d4d4d4;
	}
	:global(.select-popup) {
		width: var(--anchor-width);
		padding: 6px 0;
		border-radius: 12px;
		background-color: #ffffff;
		border: 1px solid #d4d4d4;
	}
	:global(.select-search) {
		height: 44px;
		padding: 0 20px;
	}
	:global(.select-item) {
		display: flex;
		flex-direction: row;
		justify-content: space-between;
		padding: 12px 20px;
	}
	:global(.select-item.ui-disabled) {
		opacity: 0.4;
	}
</style>
