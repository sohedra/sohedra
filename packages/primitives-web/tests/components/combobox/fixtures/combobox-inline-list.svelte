<!-- An inline combobox: Root (`inline`, `open`) > Input > List, its items from `items` through Combobox.Collection, or rendered with their `index` (`indexed`). -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let {
		items,
		rootProps = {},
		indexed = false,
		buttons = [],
		...rest
	}: {
		items: readonly string[];
		rootProps?: Record<string, unknown>;
		indexed?: boolean;
		buttons?: { label: string; value?: string }[];
		value?: string | null;
	} = $props();

	// svelte-ignore state_referenced_locally
	const owned = "value" in rest;
	// svelte-ignore state_referenced_locally
	let value: string | null | undefined = $state(rest.value);
</script>

{#snippet list()}
	<Combobox.Input data-testid="input" />
	<Combobox.List>
		{#if indexed}
			{#each items as item, index (item)}
				<Combobox.Item value={item} {index}>{item}</Combobox.Item>
			{/each}
		{:else}
			<Combobox.Collection>
				{#snippet children(item: string)}
					<Combobox.Item value={item}>{item}</Combobox.Item>
				{/snippet}
			</Combobox.Collection>
		{/if}
	</Combobox.List>
{/snippet}

{#if owned}
	<Combobox.Root {items} inline open {...rootProps} bind:value>{@render list()}</Combobox.Root>
{:else}
	<Combobox.Root {items} inline open {...rootProps}>{@render list()}</Combobox.Root>
{/if}
{#each buttons as button (button.label)}
	<button
		type="button"
		onclick={() => {
			if (button.value !== undefined) {
				value = button.value;
			}
		}}
	>
		{button.label}
	</button>
{/each}
