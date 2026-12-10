<!--
  A menu and its submenu, both kept mounted, whose `open` the app holds and sets in one update
  (`open`); the app never applies the Root's writes. `submenuFollows` lets the submenu's close stick
  (the app keeps it closed once it asks), and `cancelRootEscape` cancels the Root's Escape close.
-->
<script lang="ts">
	import { REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuSubmenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		open,
		submenuFollows = false,
		cancelRootEscape = false,
		onSubmenuOpenChange,
	}: {
		open: boolean;
		submenuFollows?: boolean;
		cancelRootEscape?: boolean;
		onSubmenuOpenChange?: MenuSubmenuRootProps["onOpenChange"];
	} = $props();

	let submenuClosed = $state(false);
</script>

<Menu.Root
	bind:open={() => open, () => {}}
	onOpenChange={(_, details) => {
		if (cancelRootEscape && details.reason === REASONS.escapeKey) {
			details.cancel();
		}
	}}
>
	<Menu.Trigger>Menu</Menu.Trigger>
	<Menu.Portal keepMounted>
		<Menu.Positioner>
			<Menu.Popup data-testid="menu">
				<Menu.SubmenuRoot
					bind:open={
						() => open && !submenuClosed,
						(next) => {
							if (submenuFollows) {
								submenuClosed = !next;
							}
						}
					}
					onOpenChange={onSubmenuOpenChange}
				>
					<Menu.SubmenuTrigger data-testid="submenu-trigger">More</Menu.SubmenuTrigger>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu" />
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
