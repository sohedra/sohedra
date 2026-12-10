<!--
  A menu with a submenu whose two detached triggers (`menu-trigger-1`, `menu-trigger-2`) sit in two
  open popovers; `handle` opens it from either.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuHandle } from "#lib/components/menu/menu-types.js";
	import { Popover } from "#lib/components/popover/index.js";

	let { handle }: { handle: MenuHandle<unknown> } = $props();
</script>

{#each [1, 2] as index (index)}
	<Popover.Root defaultOpen>
		<Popover.Portal>
			<Popover.Positioner>
				<Popover.Popup data-testid="popover-{index}">
					<Menu.Trigger {handle} id="menu-trigger-{index}">Menu {index}</Menu.Trigger>
				</Popover.Popup>
			</Popover.Positioner>
		</Popover.Portal>
	</Popover.Root>
{/each}
<Menu.Root {handle}>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="menu">
				<Menu.Item>Item</Menu.Item>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger delay={0}>More</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup data-testid="submenu">
								<Menu.Item>Nested item</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
