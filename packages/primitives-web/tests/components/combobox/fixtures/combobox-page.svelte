<!-- A combobox as a page renders it, for the axe checks: an input labelled by a visible text with `aria-labelledby` (or, with `field`, a Field.Label with a description), a trigger, a clear… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Field } from "#lib/components/field/index.js";

	let {
		multiple = false,
		field = false,
		inputInside = false,
	}: { multiple?: boolean; field?: boolean; inputInside?: boolean } = $props();

	// Inside a Field, the Field.Label names the input.
	const inputLabel = $derived(field ? {} : { "aria-labelledby": "produce-label" });

	const groups = [
		{ value: "Fruits", items: ["Apple", "Banana", "Cherry"] },
		{ value: "Vegetables", items: ["Carrot", "Leek"] },
	];
</script>

{#snippet list()}
	<Combobox.Empty>No produce found.</Combobox.Empty>
	<Combobox.List>
		<Combobox.Collection>
			{#snippet children(group: { value: string; items: string[] }, index: number)}
				{#if index > 0}<Combobox.Separator />{/if}
				<Combobox.Group items={group.items}>
					<Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item} disabled={item === "Leek"}>
								<Combobox.ItemIndicator>✓</Combobox.ItemIndicator>
								{item}
							</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.Group>
			{/snippet}
		</Combobox.Collection>
	</Combobox.List>
{/snippet}

{#snippet combobox()}
	<Combobox.Root
		items={groups}
		name="produce"
		{multiple}
		defaultValue={multiple ? ["Apple", "Carrot"] : "Banana"}
	>
		{#if inputInside}
			<Combobox.Label>Produce</Combobox.Label>
			<Combobox.Trigger>
				<Combobox.Value placeholder="Pick produce" />
				<Combobox.Icon>▾</Combobox.Icon>
			</Combobox.Trigger>
		{:else}
			{#if !field}<span id="produce-label">Produce</span>{/if}
			{#if multiple}
				<Combobox.Chips>
					<Combobox.Value>
						{#snippet children(value: string[])}
							{#each value as chip (chip)}
								<Combobox.Chip aria-label={chip}>
									{chip}
									<Combobox.ChipRemove aria-label={`Remove ${chip}`}>×</Combobox.ChipRemove>
								</Combobox.Chip>
							{/each}
						{/snippet}
					</Combobox.Value>
					<Combobox.Input {...inputLabel} />
				</Combobox.Chips>
			{:else}
				<Combobox.InputGroup>
					<Combobox.Input {...inputLabel} />
					<Combobox.Clear aria-label="Clear">×</Combobox.Clear>
					<Combobox.Trigger aria-label="Show produce"
						><Combobox.Icon>▾</Combobox.Icon></Combobox.Trigger
					>
				</Combobox.InputGroup>
			{/if}
		{/if}
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup aria-label={inputInside ? "Produce" : undefined}>
					<Combobox.Arrow />
					{#if inputInside}<Combobox.Input aria-label="Search produce" />{/if}
					<Combobox.Status>5 results</Combobox.Status>
					{@render list()}
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
{/snippet}

<main style="padding-top: 200px">
	<h1>Order</h1>
	{#if field}
		<Field.Root>
			<Field.Label>Produce</Field.Label>
			{@render combobox()}
			<Field.Description>Pick what goes in the basket.</Field.Description>
		</Field.Root>
	{:else}
		{@render combobox()}
	{/if}
</main>
