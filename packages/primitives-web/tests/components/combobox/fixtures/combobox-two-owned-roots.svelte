<!--
  The `App` of the force-mount case: a Set button, then two comboboxes whose values are the
  App's own state (`onValueChange={setValue}`), labelled Apple/Banana: one with `items`, one with
  directly rendered items. The button sets both values to "banana".
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	const items = ["apple", "banana"];
	const labels: Record<string, string> = { apple: "Apple", banana: "Banana" };
	const itemToStringLabel = (item: string) => labels[item] ?? item;

	let withItems: string | null = $state(null);
	let withoutItems: string | null = $state(null);
</script>

<div>
	<button
		type="button"
		onclick={() => {
			withItems = "banana";
			withoutItems = "banana";
		}}
	>
		Set
	</button>
	<Combobox.Root {items} bind:value={withItems} {itemToStringLabel}>
		<Combobox.Input data-testid="items-input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Collection>
							{#snippet children(item: string)}
								<Combobox.Item value={item}>{labels[item]}</Combobox.Item>
							{/snippet}
						</Combobox.Collection>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
	<Combobox.Root bind:value={withoutItems} {itemToStringLabel}>
		<Combobox.Input data-testid="plain-input" />
		<Combobox.Portal>
			<Combobox.Positioner>
				<Combobox.Popup>
					<Combobox.List>
						<Combobox.Item value="apple">Apple</Combobox.Item>
						<Combobox.Item value="banana">Banana</Combobox.Item>
					</Combobox.List>
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	</Combobox.Root>
</div>
