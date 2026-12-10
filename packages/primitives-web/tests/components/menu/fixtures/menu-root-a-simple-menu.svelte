<!-- A menu with one item: the tree of the MenuRoot.test.tsx canceled Shift+Tab close case. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let { rootProps = {} }: { rootProps?: Partial<MenuRootProps> } = $props();
</script>

<Menu.Root {...rootProps}>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Item</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
