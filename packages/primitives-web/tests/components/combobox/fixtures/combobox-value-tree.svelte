<!-- Combobox.Value (`valueProps`) in a combobox (`rootProps`): bare in the root (`place: "root"`), as the content of a Trigger `data-testid="value"` (`"trigger"`, the default) or in a `<span… -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Combobox } from "#lib/components/combobox/index.js";

	interface Labeled {
		value: unknown;
		label: unknown;
	}

	let {
		rootProps = {},
		valueProps = {},
		place = "trigger",
		rendered,
		collection = false,
		grouped = false,
		inputInside = false,
		withEmpty = false,
		popupProps = {},
		buttons = [],
	}: {
		rootProps?: Record<string, unknown>;
		valueProps?: Record<string, unknown>;
		place?: "root" | "trigger" | "span";
		rendered?: { value: unknown; text: string }[];
		collection?: boolean;
		grouped?: boolean;
		inputInside?: boolean;
		withEmpty?: boolean;
		popupProps?: Record<string, unknown>;
		buttons?: { label: string; onclick: () => void }[];
	} = $props();

	const items = $derived((rootProps.items ?? []) as Labeled[]);
	const isSnippet = (label: unknown): label is Snippet => typeof label === "function";
</script>

{#snippet item(entry: Labeled)}
	<Combobox.Item value={entry}>
		{#if isSnippet(entry.label)}{@render entry.label()}{:else}{entry.label}{/if}
	</Combobox.Item>
{/snippet}

{#each buttons as button (button.label)}
	<button type="button" onclick={button.onclick}>{button.label}</button>
{/each}
<Combobox.Root {...rootProps} bind:value={() => rootProps.value, () => {}}>
	{#if place === "root"}
		<Combobox.Value {...valueProps} />
	{:else}
		<Combobox.Trigger data-testid={place === "trigger" ? "value" : undefined}>
			{#if place === "span"}
				<span data-testid="value"><Combobox.Value {...valueProps} /></span>
			{:else}
				<Combobox.Value {...valueProps} />
			{/if}
		</Combobox.Trigger>
	{/if}
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup {...popupProps}>
				{#if inputInside}
					<div><Combobox.Input /></div>
				{/if}
				{#if withEmpty}<Combobox.Empty>No countries found.</Combobox.Empty>{/if}
				<Combobox.List>
					{#if rendered}
						{#each rendered as spec, index (index)}
							<Combobox.Item value={spec.value}>{spec.text}</Combobox.Item>
						{/each}
					{:else if collection}
						<Combobox.Collection>
							{#snippet children(entry: unknown)}{@render item(entry as Labeled)}{/snippet}
						</Combobox.Collection>
					{:else if grouped}
						{#each items as group, index (index)}
							<Combobox.Group items={(group as unknown as { items: Labeled[] }).items}>
								{#each (group as unknown as { items: Labeled[] }).items as entry, at (at)}
									{@render item(entry)}
								{/each}
							</Combobox.Group>
						{/each}
					{:else}
						{#each items as entry, index (index)}{@render item(entry)}{/each}
					{/if}
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
