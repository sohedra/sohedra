<!-- A multiple combobox (`rootProps`) without a popup whose Chips render, from Combobox.Value, a Chip for each of the first `shown` selected items (`data-testid` the item, keyed by it) and then… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		rootProps = {},
		shown,
		summary = false,
	}: { rootProps?: Record<string, unknown>; shown?: number; summary?: boolean } = $props();
</script>

<Combobox.Root
	multiple
	{...rootProps}
	bind:open={() => rootProps.open as boolean | undefined, () => {}}
>
	<Combobox.Chips>
		<Combobox.Value>
			{#snippet children(value: string[])}
				{#if summary}
					<span>{`+${value.length} selected`}</span>
				{:else}
					{#each value.slice(0, shown) as item (item)}
						<Combobox.Chip data-testid={item}>{item}</Combobox.Chip>
					{/each}
				{/if}
				<Combobox.Input data-testid="input" />
			{/snippet}
		</Combobox.Value>
	</Combobox.Chips>
</Combobox.Root>
