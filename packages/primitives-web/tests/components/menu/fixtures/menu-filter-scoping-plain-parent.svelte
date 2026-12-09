<!-- A plain open menu with an open filterable submenu ("filters a submenu of a plain menu"). -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root open>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Rename</Menu.Item>
				<Menu.FilterProvider>
					<Menu.SubmenuRoot open>
						<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter folders" />
									<Menu.List>
										<Menu.Item>Projects</Menu.Item>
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
