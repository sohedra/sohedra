<!-- The `App`s that filter the items they render by the query: a root without `items` rendering (keyed by item) the `items` that `match` the fixture's own query. -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		items,
		match = (item: string, query: string) => item.startsWith(query),
		controlled = false,
		rootProps = {},
		listProps = {},
	}: {
		items: readonly string[];
		match?: (item: string, query: string) => boolean;
		controlled?: boolean;
		rootProps?: Record<string, unknown>;
		listProps?: Record<string, unknown>;
	} = $props();

	let query = $state("");
	const visibleItems = $derived(items.filter((item) => match(item, query)));
</script>

{#snippet content()}
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List {...listProps}>
					{#each visibleItems as item (item)}
						<Combobox.Item value={item}>{item}</Combobox.Item>
					{/each}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
{/snippet}

{#if controlled}
	<Combobox.Root {...rootProps} bind:inputValue={query}>{@render content()}</Combobox.Root>
{:else}
	<Combobox.Root {...rootProps} onInputValueChange={(next: string) => (query = next)}
		>{@render content()}</Combobox.Root
	>
{/if}
