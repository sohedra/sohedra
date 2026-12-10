<!-- The grid trees of the `prop: grid` block: an open `grid` combobox (more root props in `rootProps`) whose List holds a Combobox.Row of items per entry of `rows`. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";

	let {
		rows,
		rootProps = {},
		grouped = false,
		groupLabel,
		direction = "ltr",
		label = (value: string) => value,
	}: {
		rows: string[][];
		rootProps?: Record<string, unknown>;
		grouped?: boolean;
		groupLabel?: string;
		direction?: "ltr" | "rtl";
		label?: (value: string) => string;
	} = $props();
</script>

{#snippet row(values: string[])}
	<Combobox.Row>
		{#each values as value (value)}
			<Combobox.Item {value}>{label(value)}</Combobox.Item>
		{/each}
	</Combobox.Row>
{/snippet}

<DirectionProvider {direction}>
	<Combobox.Root grid defaultOpen {...rootProps}>
		<Combobox.Input data-testid="input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						{#each rows as values, index (index)}
							{#if grouped}
								<Combobox.Group>
									{#if groupLabel}<Combobox.GroupLabel>{groupLabel}</Combobox.GroupLabel>{/if}
									{@render row(values)}
								</Combobox.Group>
							{:else}
								{@render row(values)}
							{/if}
						{/each}
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</DirectionProvider>
