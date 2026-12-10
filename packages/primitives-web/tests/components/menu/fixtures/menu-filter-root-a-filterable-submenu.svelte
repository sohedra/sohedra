<!-- The `FilterableSubmenu`: only the submenu filters; the outer menu is an ordinary one. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Rename</Menu.Item>
				<Menu.FilterProvider>
					<Menu.SubmenuRoot>
						<Menu.SubmenuTrigger delay={0}>Move to folder</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter folders" />
									<Menu.List>
										<Menu.Item>Documents</Menu.Item>
										<Menu.Item>Downloads</Menu.Item>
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
