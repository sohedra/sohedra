<!--
  An open menu with two sibling submenus: the first's `open` held by the app (`openFirst()`), the
  second kept mounted with a hover delay of 100 ms.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuSubmenuRootProps } from "#lib/components/menu/menu-types.js";

	let { onSecondOpenChange }: { onSecondOpenChange?: MenuSubmenuRootProps["onOpenChange"] } =
		$props();

	let firstOpen = $state(false);

	/** Opens the first submenu, as the app's own code does. */
	export function openFirst(): void {
		firstOpen = true;
	}
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.SubmenuRoot bind:open={firstOpen}>
					<Menu.SubmenuTrigger>First</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="first-popup">
								<Menu.Item>First item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
				<Menu.SubmenuRoot onOpenChange={onSecondOpenChange}>
					<Menu.SubmenuTrigger delay={100}>Second</Menu.SubmenuTrigger>
					<Menu.Portal keepMounted>
						<Menu.Positioner>
							<Menu.Popup data-testid="second-popup">
								<Menu.Item>Second item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
