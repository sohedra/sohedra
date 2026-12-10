<!-- The always-highlighting filterable submenu, open inside a plain open menu. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.FilterProvider autoHighlight="always">
					<Menu.SubmenuRoot defaultOpen>
						<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter destinations" />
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
