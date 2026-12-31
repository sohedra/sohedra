<!-- A multiple combobox (`rootProps`) whose Chips (`data-testid="chips"`, `chipsProps`) hold a written-out Chip for each of `chips` (`data-testid="chip-<item>"`, `chipProps`) and then the Input… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Field } from "#lib/components/field/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import KeyedItems from "./combobox-keyed-items.svelte";

	let {
		chips = [],
		fromValue = false,
		rootProps = {},
		chipsProps = {},
		chipProps = {},
		inputProps = {},
		withRemove = false,
		removeProps = {},
		removeAsDiv = false,
		input = "chips",
		inputWhenOpen = false,
		popupItems,
		keyed = false,
		withTrigger = false,
		withOutside = false,
		field,
		rtl = false,
	}: {
		chips?: string[];
		fromValue?: boolean;
		rootProps?: Record<string, unknown>;
		chipsProps?: Record<string, unknown>;
		chipProps?: Record<string, unknown>;
		inputProps?: Record<string, unknown>;
		withRemove?: boolean;
		removeProps?: Record<string, unknown>;
		removeAsDiv?: boolean;
		input?: "chips" | "before" | "popup" | "none";
		inputWhenOpen?: boolean;
		popupItems?: string[];
		keyed?: boolean;
		withTrigger?: boolean;
		withOutside?: boolean;
		field?: Record<string, unknown>;
		rtl?: boolean;
	} = $props();

	const inputShown = $derived(!inputWhenOpen || rootProps.open === true);
</script>

{#snippet removeDiv({ props }: RenderSnippetProps<unknown>)}
	<div {...props}></div>
{/snippet}

{#snippet chip(item: string)}
	<Combobox.Chip data-testid="chip-{item}" {...chipProps}>
		{item}{#if withRemove}
			<Combobox.ChipRemove
				data-testid="remove-{item}"
				nativeButton={!removeAsDiv}
				render={removeAsDiv ? removeDiv : undefined}
				{...removeProps}
			>
				×
			</Combobox.ChipRemove>
		{/if}
	</Combobox.Chip>
{/snippet}

{#snippet comboboxInput()}
	{#if inputShown}<Combobox.Input data-testid="input" {...inputProps} />{/if}
{/snippet}

{#snippet combobox()}
	<Combobox.Root
		multiple
		{...rootProps}
		bind:open={() => rootProps.open as boolean | undefined, () => {}}
	>
		{#if input === "before"}{@render comboboxInput()}{/if}
		<Combobox.Chips data-testid="chips" {...chipsProps}>
			{#if fromValue}
				<Combobox.Value>
					{#snippet children(value: string[])}
						{#each value as item (item)}{@render chip(item)}{/each}
					{/snippet}
				</Combobox.Value>
			{:else}
				{#each chips as item (item)}{@render chip(item)}{/each}
			{/if}
			{#if input === "chips"}{@render comboboxInput()}{/if}
		</Combobox.Chips>
		{#if withTrigger}<Combobox.Trigger>Open</Combobox.Trigger>{/if}
		{#if popupItems}
			<Combobox.Portal>
				<Combobox.Positioner>
					<Combobox.Popup>
						{#if input === "popup"}{@render comboboxInput()}{/if}
						<Combobox.List>
							{#if keyed}
								<KeyedItems>
									{#snippet children(item: unknown)}
										<Combobox.Item value={item}>{item}</Combobox.Item>
									{/snippet}
								</KeyedItems>
							{:else}
								{#each popupItems as item (item)}
									<Combobox.Item value={item}>{item}</Combobox.Item>
								{/each}
							{/if}
						</Combobox.List>
					</Combobox.Popup>
				</Combobox.Positioner>
			</Combobox.Portal>
		{/if}
	</Combobox.Root>
{/snippet}

{#snippet fielded()}
	{#if field}
		<Field.Root {...field}>{@render combobox()}</Field.Root>
	{:else}
		{@render combobox()}
	{/if}
{/snippet}

{#if withOutside}<button data-testid="outside">outside</button>{/if}
{#if rtl}
	<DirectionProvider direction="rtl">{@render fielded()}</DirectionProvider>
{:else}
	{@render fielded()}
{/if}
