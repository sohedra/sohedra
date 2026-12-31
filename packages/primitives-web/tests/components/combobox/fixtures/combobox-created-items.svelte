<!-- The createItems trees: a Combobox.Root (`rootProps`, whose `items` is a createItems() collection) with an Input (`inputProps`, `data-testid="input"`) and a List straight in the root, or… -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Combobox } from "#lib/components/combobox/index.js";

	import KeyedItems from "./combobox-keyed-items.svelte";

	type Entry = { id?: unknown; name?: unknown } | null;
	type Group = { value: string; items: unknown[] };

	let {
		rootProps = {},
		inputProps = {},
		withInput = true,
		withPortal = false,
		list = "collection",
		explicit = [],
		to,
		groupLabel = true,
		itemValue = (item: unknown) => (item as Entry)?.id,
		itemText = (item: unknown) => String((item as Entry)?.name),
		details,
		withValueSpan = false,
		placeholder,
		valueProps = {},
		valueChildren,
		trigger,
	}: {
		rootProps?: Record<string, unknown>;
		inputProps?: Record<string, unknown>;
		withInput?: boolean;
		withPortal?: boolean;
		list?: "collection" | "keyed" | "explicit" | "groups" | "none";
		explicit?: readonly unknown[];
		to?: number;
		groupLabel?: boolean;
		itemValue?: (item: unknown) => unknown;
		itemText?: (item: unknown) => string;
		details?: (item: unknown) => string[];
		withValueSpan?: boolean;
		placeholder?: string;
		valueProps?: Record<string, unknown>;
		valueChildren?: Snippet<[unknown]>;
		trigger?: "open" | "value";
	} = $props();
</script>

{#snippet item(entry: unknown)}
	{#if entry != null}
		<Combobox.Item value={itemValue(entry)}>
			{#if details}
				<strong>{itemText(entry)}</strong>{#each details(entry) as detail (detail)}
					<span>{detail}</span>
				{/each}
			{:else}
				{itemText(entry)}
			{/if}
		</Combobox.Item>
	{/if}
{/snippet}

{#snippet listContent()}
	<Combobox.List>
		{#if list === "collection"}
			<Combobox.Collection>
				{#snippet children(entry: unknown)}{@render item(entry)}{/snippet}
			</Combobox.Collection>
		{:else if list === "keyed"}
			<KeyedItems {to}>
				{#snippet children(entry: unknown)}{@render item(entry)}{/snippet}
			</KeyedItems>
		{:else if list === "explicit"}
			{#each explicit as entry, index (index)}{@render item(entry)}{/each}
		{:else if list === "groups"}
			<Combobox.Collection>
				{#snippet children(group: Group)}
					<Combobox.Group items={group.items}>
						{#if groupLabel}<Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>{/if}
						<Combobox.Collection>
							{#snippet children(entry: unknown)}{@render item(entry)}{/snippet}
						</Combobox.Collection>
					</Combobox.Group>
				{/snippet}
			</Combobox.Collection>
		{/if}
	</Combobox.List>
{/snippet}

<Combobox.Root {...rootProps} bind:value={() => rootProps.value, () => {}}>
	{#if withInput}<Combobox.Input data-testid="input" {...inputProps} />{/if}
	{#if placeholder !== undefined}
		<span data-testid="placeholder"><Combobox.Value {placeholder} /></span>
	{/if}
	{#if withValueSpan}
		<span data-testid="value"><Combobox.Value {...valueProps} children={valueChildren} /></span>
	{/if}
	{#if trigger === "open"}
		<Combobox.Trigger>Open</Combobox.Trigger>
	{:else if trigger === "value"}
		<Combobox.Trigger data-testid="trigger"><Combobox.Value /></Combobox.Trigger>
	{/if}
	{#if list !== "none"}
		{#if withPortal}
			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>{@render listContent()}</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		{:else}
			{@render listContent()}
		{/if}
	{/if}
</Combobox.Root>
