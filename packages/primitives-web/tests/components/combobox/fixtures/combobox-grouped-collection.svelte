<!--
  The grouped tree of the `filteredItems` block: the root's `items` are groups, each a
  Combobox.Group with its own `items` rendered through a nested Combobox.Collection. More root
  props in `rootProps`.
-->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";

	type Group = { value: string; items: string[] };

	let { groups, rootProps = {} }: { groups: Group[]; rootProps?: Record<string, unknown> } =
		$props();
</script>

<Combobox.Root items={groups} {...rootProps}>
	<Combobox.Input data-testid="input" />
	<Combobox.Portal>
		<Combobox.Positioner>
			<Combobox.Popup>
				<Combobox.List>
					<Combobox.Collection>
						{#snippet children(group: Group)}
							<Combobox.Group items={group.items}>
								<Combobox.GroupLabel>{group.value}</Combobox.GroupLabel>
								<Combobox.Collection>
									{#snippet children(item: string)}
										<Combobox.Item value={item}>{item}</Combobox.Item>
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
