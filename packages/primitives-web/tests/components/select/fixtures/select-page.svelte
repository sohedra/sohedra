<!--
  A select as a page has it, labelled (by a Field with `field`), with every part; `multiple` and
  `aligned` set the Root and the Positioner. Test ids find the label and trigger in server HTML.
-->
<script lang="ts">
	import { Field } from "#lib/components/field/index.js";
	import { Select } from "#lib/components/select/index.js";

	let {
		multiple = false,
		field = false,
		aligned = false,
	}: { multiple?: boolean; field?: boolean; aligned?: boolean } = $props();

	const fruits = ["Apple", "Banana", "Cherry"];
	const vegetables = ["Carrot", "Leek"];
</script>

{#snippet item(name: string, disabled = false)}
	<Select.Item value={name.toLowerCase()} {disabled}>
		<Select.ItemIndicator keepMounted>✓</Select.ItemIndicator>
		<Select.ItemText>{name}</Select.ItemText>
	</Select.Item>
{/snippet}

{#snippet select()}
	<Select.Root name="produce" {multiple} defaultValue={multiple ? ["apple", "leek"] : "banana"}>
		{#if !field}<Select.Label data-testid="label">Produce</Select.Label>{/if}
		<Select.Trigger data-testid="trigger">
			<Select.Value placeholder="Pick produce" />
			<Select.Icon>▾</Select.Icon>
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner alignItemWithTrigger={aligned}>
				<Select.Popup>
					<Select.ScrollUpArrow />
					<Select.List>
						<Select.Group>
							<Select.GroupLabel>Fruits</Select.GroupLabel>
							{#each fruits as name (name)}{@render item(name)}{/each}
						</Select.Group>
						<Select.Separator />
						<Select.Group>
							<Select.GroupLabel>Vegetables</Select.GroupLabel>
							{#each vegetables as name (name)}{@render item(name)}{/each}
							{@render item("Kale", true)}
						</Select.Group>
					</Select.List>
					<Select.ScrollDownArrow />
					<Select.Arrow />
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<main style="padding-top: 200px">
	<h1>Order</h1>
	{#if field}
		<Field.Root>
			<Field.Label>Produce</Field.Label>
			{@render select()}
			<Field.Description>Pick what goes in the basket.</Field.Description>
		</Field.Root>
	{:else}
		{@render select()}
	{/if}
</main>
