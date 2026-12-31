<!-- The Autocomplete trees in `coverage edge cases`: an Autocomplete.Root (Autocomplete.Root with Autocomplete.Root's defaults, as AutocompleteRoot.tsx renders it; its… -->
<script lang="ts">
	import { Autocomplete } from "#lib/components/autocomplete/index.js";
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		items,
		rendered,
		defaultValue,
		rootProps = {},
		bareList = false,
		inputInside = false,
		formLabel,
		field,
		withInput = true,
		withClear = false,
		withPopup = true,
	}: {
		items?: string[];
		rendered?: string[];
		defaultValue?: string;
		rootProps?: Record<string, unknown>;
		bareList?: boolean;
		inputInside?: boolean;
		formLabel?: string;
		field?: Record<string, unknown>;
		withInput?: boolean;
		withClear?: boolean;
		withPopup?: boolean;
	} = $props();
</script>

{#snippet list()}
	<Combobox.List>
		{#if rendered}
			{#each rendered as item (item)}<Combobox.Item value={item}>{item}</Combobox.Item>{/each}
		{:else}
			<Combobox.Collection>
				{#snippet children(item: string)}
					<Combobox.Item value={item}>{item}</Combobox.Item>
				{/snippet}
			</Combobox.Collection>
		{/if}
	</Combobox.List>
{/snippet}

{#snippet autocomplete()}
	<Autocomplete.Root {items} {defaultValue} {...rootProps}>
		{#if inputInside}
			<Autocomplete.Trigger data-testid="trigger">Open</Autocomplete.Trigger>
		{:else if withInput}
			<Autocomplete.Input data-testid="input" />
		{/if}
		{#if withClear}<Autocomplete.Clear data-testid="clear" />{/if}
		{#if bareList}
			{@render list()}
		{:else if withPopup}
			<Autocomplete.Portal>
				<Autocomplete.Positioner>
					<Autocomplete.Popup>
						{#if inputInside}<Autocomplete.Input data-testid="input" />{:else}{@render list()}{/if}
					</Autocomplete.Popup>
				</Autocomplete.Positioner>
			</Autocomplete.Portal>
		{/if}
	</Autocomplete.Root>
{/snippet}

{#snippet fielded()}
	{#if field}
		<Field.Root {...field}>{@render autocomplete()}</Field.Root>
	{:else}
		{@render autocomplete()}
	{/if}
{/snippet}

{#if formLabel}
	<form aria-label={formLabel}>{@render fielded()}</form>
{:else}
	{@render fielded()}
{/if}
