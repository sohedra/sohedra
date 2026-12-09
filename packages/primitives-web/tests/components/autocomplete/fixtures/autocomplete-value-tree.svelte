<!-- The Autocomplete.Value trees: a Root (`defaultValue`) with an Autocomplete.Value inside a Trigger (`inTrigger`) or straight in the root, and a Portal > Positioner > Popup > List of `items`. -->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		defaultValue,
		inTrigger = false,
		kind = "fn",
		markEmpty = false,
		items = [],
	}: {
		defaultValue?: string;
		inTrigger?: boolean;
		kind?: "fn" | "text" | "complex";
		markEmpty?: boolean;
		items?: { value: string; text: string }[];
	} = $props();
</script>

{#snippet value()}
	{#if kind === "fn"}
		<Autocomplete.Value>
			{#snippet children(val: string)}
				<div data-testid="value">{markEmpty && val === "" ? "empty" : String(val)}</div>
			{/snippet}
		</Autocomplete.Value>
	{:else if kind === "text"}
		<Autocomplete.Value>Custom Display Text</Autocomplete.Value>
	{:else}
		<Autocomplete.Value>
			<span data-testid="complex"><strong>Bold</strong> and <em>italic</em> text</span>
		</Autocomplete.Value>
	{/if}
{/snippet}

<Autocomplete.Root {defaultValue}>
	{#if inTrigger}
		<Autocomplete.Trigger>{@render value()}</Autocomplete.Trigger>
	{:else}
		{@render value()}
	{/if}
	<Autocomplete.Portal>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				<Autocomplete.List>
					{#each items as item (item.value)}
						<Autocomplete.Item value={item.value}>{item.text}</Autocomplete.Item>
					{/each}
				</Autocomplete.List>
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>
