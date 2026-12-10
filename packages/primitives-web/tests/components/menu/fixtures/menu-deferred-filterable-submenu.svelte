<!-- The filterable trees of the screen reader press tests: a filterable menu (open by default) with a "Share" item and a filterable submenu ("More", `data-testid="submenu-trigger"`) whose popup… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { keepMounted = false }: { keepMounted?: boolean } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Open menu</Menu.Trigger>
		<Menu.Portal {keepMounted}>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Share</Menu.Item>
						<Menu.FilterProvider>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
								<Menu.Portal {keepMounted}>
									<Menu.Positioner>
										<Menu.Popup data-testid="submenu">
											<Menu.Input aria-label="Filter more" />
											<Menu.List>
												<Menu.Item>Alpha</Menu.Item>
											</Menu.List>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						</Menu.FilterProvider>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
