<!--
  A menu with an item and a submenu, for the popups' `data-instant`; `keepSubmenuMounted` keeps the
  submenu's Portal mounted.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { keepSubmenuMounted = false }: { keepSubmenuMounted?: boolean } = $props();
</script>

<Menu.Root>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="popup">
				<Menu.Item>Item</Menu.Item>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
					<Menu.Portal keepMounted={keepSubmenuMounted}>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu-popup">
								<Menu.Item>Sub item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
