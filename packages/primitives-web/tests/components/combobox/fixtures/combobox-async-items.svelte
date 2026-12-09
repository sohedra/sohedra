<!--
  The `AsyncItemsCombobox`: once the popup has closed after a selection, the items become
  only the selected value.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	let items = $state(["Apple", "Banana", "Cherry"]);
	let selectedValue: string | null = $state(null);
</script>

<Combobox.Root
	{items}
	onValueChange={(value: string | null) => {
		selectedValue = value;
	}}
	onOpenChangeComplete={(open) => {
		if (!open && selectedValue) {
			items = [selectedValue];
		}
	}}
>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(item: string)}
							<Combobox.Item value={item}>{item}</Combobox.Item>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
