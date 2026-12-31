<!-- The Group and GroupLabel trees: an open combobox (`open`) with a Combobox.Group holding a GroupLabel per entry of `labels` (keyed by its `key`, with its `id`, and `labelProps`) and an item… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		wrap,
		labels,
		labelProps = {},
		items = [],
	}: {
		wrap: "positioner" | "popup" | "root";
		labels: { key: string; text: string; id?: string }[];
		labelProps?: Record<string, unknown>;
		items?: string[];
	} = $props();
</script>

{#snippet group()}
	<Combobox.Group>
		{#each labels as label (label.key)}
			<Combobox.GroupLabel id={label.id} {...labelProps}>{label.text}</Combobox.GroupLabel>
		{/each}
		{#each items as item (item)}
			<Combobox.Item value={item}>{item[0]!.toUpperCase() + item.slice(1)}</Combobox.Item>
		{/each}
	</Combobox.Group>
{/snippet}

<Combobox.Root open>
	{#if wrap === "root"}
		{@render group()}
	{:else}
		<Combobox.Portal>
			<Combobox.Positioner>
				{#if wrap === "popup"}
					<Combobox.Popup>{@render group()}</Combobox.Popup>
				{:else}
					{@render group()}
				{/if}
			</Combobox.Positioner>
		</Combobox.Portal>
	{/if}
</Combobox.Root>
