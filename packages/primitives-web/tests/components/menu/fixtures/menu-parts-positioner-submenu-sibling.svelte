<!--
  The "closes an open submenu with a sibling reason" tree: a menu whose `open` only the test
  changes (the `useState` + `closeParent`, here a bindable prop the test sets), with a
  kept-mounted portal and an initially open submenu that reports its open changes.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";

	let {
		open = $bindable(true),
		onSubmenuOpenChange,
	}: {
		open?: boolean;
		onSubmenuOpenChange: (open: boolean, details: MenuRootChangeEventDetails) => void;
	} = $props();
</script>

<Menu.Root bind:open>
	<Menu.Trigger>Open</Menu.Trigger>
	<Menu.Portal keepMounted>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.SubmenuRoot defaultOpen onOpenChange={onSubmenuOpenChange}>
					<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu-popup" />
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
