<!-- A default-open plain menu with a filterable submenu whose trigger doesn't open on hover. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.FilterProvider>
					<Menu.SubmenuRoot>
						<Menu.SubmenuTrigger openOnHover={false}>Move to</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter destinations" />
									<Menu.List>
										<Menu.Item>Documents</Menu.Item>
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
