<!-- The `PlainParentMenu` (MenuFilterSubmenuRoot.test.tsx): an open plain menu with a filterable submenu between two items. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		providerProps = {},
		submenuProps = {},
		triggerProps = {},
		withDelete = true,
	}: {
		providerProps?: Partial<MenuFilterProviderProps>;
		submenuProps?: Partial<MenuSubmenuRootProps>;
		triggerProps?: Partial<MenuSubmenuTriggerProps>;
		withDelete?: boolean;
	} = $props();
</script>

<Menu.Root open>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.Item>Rename</Menu.Item>
				<Menu.FilterProvider {...providerProps}>
					<Menu.SubmenuRoot {...submenuProps}>
						<Menu.SubmenuTrigger data-testid="submenu-trigger" {...triggerProps}
							>Move to</Menu.SubmenuTrigger
						>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter folders" />
									<Menu.List data-testid="submenu-list">
										<Menu.Item>Projects</Menu.Item>
										<Menu.Item>Archive</Menu.Item>
									</Menu.List>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.FilterProvider>
				{#if withDelete}<Menu.Item>Delete</Menu.Item>{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
