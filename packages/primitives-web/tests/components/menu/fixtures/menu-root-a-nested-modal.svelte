<!--
  The `NestedMenuWithModalProp`: an open menu whose open submenu gets the `modal` prop,
  which MenuSubmenuRootProps leaves out (upstream casts the component, this spreads the prop).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuSubmenuRootProps } from "#lib/components/menu/menu-types.js";

	const submenuProps = { defaultOpen: true, modal: false } as MenuSubmenuRootProps;
</script>

<Menu.Root open>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.SubmenuRoot {...submenuProps}>
					<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup />
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
