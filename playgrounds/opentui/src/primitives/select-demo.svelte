<script lang="ts">
	import { Select } from "@sohedra/primitives-opentui/select";

	const fruits = ["Apple", "Banana", "Cherry", "Date"].map((label) => ({ value: label, label }));
</script>

<Select.Root items={fruits}>
	<Select.Trigger border focusedBorderColor="#38bdf8" width={20} flexDirection="row" gap={1}>
		<Select.Value placeholder="Pick a fruit" />
		<Select.Icon />
	</Select.Trigger>
	<Select.Portal>
		<Select.Positioner align="start">
			<Select.Popup border backgroundColor="#1e293b" width={20}>
				{#each fruits as { value, label } (value)}
					<Select.Item {value} disabled={value === "Cherry"}>
						{#snippet render({ props, state, children })}
							<box {...props} backgroundColor={state.highlighted ? "#334155" : undefined}>
								{@render children?.()}
							</box>
						{/snippet}
						{#snippet children({ state })}
							<text fg={state.disabled ? "#777777" : "#ffffff"}>
								{state.selected ? "•" : " "} {label}
							</text>
						{/snippet}
					</Select.Item>
				{/each}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>
