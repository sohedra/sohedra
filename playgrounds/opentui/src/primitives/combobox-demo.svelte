<script lang="ts">
	import { Combobox } from "@sohedra/primitives-opentui/combobox";

	const cities = ["Amsterdam", "Ankara", "Athens", "Berlin", "Bogotá", "Bologna", "São Paulo"];
	let city: string | null | undefined = $state();
</script>

<Combobox.Root items={cities} autoHighlight bind:value={city}>
	<Combobox.InputGroup border width={24} flexDirection="row" gap={1}>
		<Combobox.Input placeholder="Type a city" flexGrow={1} />
		<Combobox.Clear />
		<Combobox.Trigger><Combobox.Icon /></Combobox.Trigger>
	</Combobox.InputGroup>
	<Combobox.Portal>
		<Combobox.Positioner align="start">
			<Combobox.Popup border backgroundColor="#1e293b" width={24}>
				<Combobox.Empty><text>No city by that name</text></Combobox.Empty>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(name: string)}
							<Combobox.Item value={name}>
								{#snippet render({ props, state, children })}
									<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
										{@render children?.()}
									</box>
								{/snippet}
								{#snippet children({ state })}
									<text>{state.selected ? "•" : " "} {name}</text>
								{/snippet}
							</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
<text>City: {city ?? "none"}</text>
