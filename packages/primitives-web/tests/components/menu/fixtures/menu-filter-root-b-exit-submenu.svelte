<!--
  The MenuFilterRoot.test.tsx "keeps submenu filtering updated during the exit transition"
  tree: a plain open menu with a filterable "Fruit" submenu (`open` bindable as `submenuOpen`)
  whose popup animates out for 10s, listing `items`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		submenuOpen = $bindable(true),
		items = ["Apple", "Banana"],
	}: { submenuOpen?: boolean; items?: string[] } = $props();
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.FilterProvider>
					<Menu.SubmenuRoot bind:open={submenuOpen}>
						<Menu.SubmenuTrigger>Fruit</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup data-testid="popup" class="filter-menu-close-test">
									<Menu.Input aria-label="Filter fruit" />
									<Menu.List>
										{#each items as item (item)}
											<Menu.Item>{item}</Menu.Item>
										{/each}
									</Menu.List>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.FilterProvider>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>

<style>
	@keyframes -global-filter-menu-close-test {
		to {
			opacity: 0;
		}
	}
	:global(.filter-menu-close-test[data-ending-style]) {
		animation: filter-menu-close-test 10s linear;
	}
</style>
