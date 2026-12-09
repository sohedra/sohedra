<!--
  A combobox over `filteredItems` given as groups, each group rendering its items through a
  Collection: the root's own props through `rootProps`. ComboboxTree's groups are static strings.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	type Group = { name: string; items: { name: string }[] };

	let { rootProps = {} }: { rootProps?: Record<string, unknown> } = $props();
</script>

<Combobox.Root {...rootProps}>
	<Combobox.Input />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(group: Group)}
							<Combobox.Group items={group.items}>
								<Combobox.Collection>
									{#snippet children(item: { name: string })}
										<Combobox.Item value={item}>{item.name}</Combobox.Item>
									{/snippet}
								</Combobox.Collection>
							</Combobox.Group>
						{/snippet}
					</Combobox.Collection>
				</Combobox.List>
			</Combobox.Popup>
		</Combobox.Positioner>
	</Combobox.Portal>
</Combobox.Root>
