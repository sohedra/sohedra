<!-- MenuRoot.test.tsx's `HighlightMenu`: two items and a submenu trigger. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let { onItemHighlighted }: Pick<MenuRootProps, "onItemHighlighted"> = $props();
</script>

<Menu.Root {onItemHighlighted}>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>One</Menu.Item>
				<Menu.Item>Two</Menu.Item>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger>Three</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner>
							<Menu.Popup>
								<Menu.Item>Nested</Menu.Item>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
