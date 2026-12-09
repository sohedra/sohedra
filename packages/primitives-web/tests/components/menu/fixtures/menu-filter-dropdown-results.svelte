<!--
  The `ServerResults` and `Results`: a filterable menu (open by default) whose list renders
  `items`, keyed by their text. `filter` and `autoHighlight` go to the provider.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuFilterProviderProps } from "#lib/components/menu/menu-types.js";

	let {
		items,
		filter,
		autoHighlight,
	}: {
		items: string[];
		filter?: MenuFilterProviderProps["filter"];
		autoHighlight?: MenuFilterProviderProps["autoHighlight"];
	} = $props();
</script>

<Menu.FilterProvider {filter} {autoHighlight}>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#each items as item (item)}
							<Menu.Item>{item}</Menu.Item>
						{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
