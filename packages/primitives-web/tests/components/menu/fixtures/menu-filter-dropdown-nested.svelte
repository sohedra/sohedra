<!-- The nested FilterDropdown roots as menus: an open filterable menu (`data-testid= "parent-popup"`, input "Filter parent items") with an open filterable submenu (`data-testid= "child-popup"`,… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	let { inline = false }: { inline?: boolean } = $props();

	let container: HTMLElement | null = $state(null);

	function onOpenChange(_open: boolean, details: MenuRootChangeEventDetails) {
		details.cancel();
	}
</script>

<Menu.FilterProvider>
	<Menu.Root open {onOpenChange}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="parent-popup">
					<Menu.Input aria-label="Filter parent items" />
					<Menu.List>
						<Menu.FilterProvider>
							<Menu.SubmenuRoot open {onOpenChange}>
								<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
								{#if !inline || container}
									<Menu.Portal container={inline ? container : undefined}>
										<Menu.Positioner>
											<Menu.Popup data-testid="child-popup">
												<Menu.Input aria-label="Filter child items" />
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								{/if}
							</Menu.SubmenuRoot>
						</Menu.FilterProvider>
					</Menu.List>
					<div bind:this={container}></div>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
