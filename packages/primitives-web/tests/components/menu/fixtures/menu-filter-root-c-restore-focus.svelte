<!--
  `describe('filterable menu navigation regressions')`: a submenu "More" (filterable with
  `filterSubmenu`) before an item "Rename" in a filterable menu.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { filterSubmenu = false }: { filterSubmenu?: boolean } = $props();
</script>

{#snippet submenu()}
	<Menu.SubmenuRoot>
		<Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if filterSubmenu}
						<Menu.Input aria-label="Filter child actions" />
						<Menu.List>
							<Menu.Item>Child action</Menu.Item>
						</Menu.List>
					{:else}
						<Menu.Item>Child action</Menu.Item>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{/snippet}

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#if filterSubmenu}
							<Menu.FilterProvider>{@render submenu()}</Menu.FilterProvider>
						{:else}
							{@render submenu()}
						{/if}
						<Menu.Item>Rename</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
