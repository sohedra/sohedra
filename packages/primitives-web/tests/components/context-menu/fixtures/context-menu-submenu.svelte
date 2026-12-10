<!-- A context menu with a submenu; the submenu's props come from the test. -->
<script lang="ts">
	import type {
		ContextMenuRootProps,
		ContextMenuSubmenuRootProps,
		ContextMenuSubmenuTriggerProps,
	} from "#lib/components/context-menu/context-menu-types.js";
	import { ContextMenu } from "#lib/components/context-menu/index.js";

	let {
		rootProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
	}: {
		rootProps?: Partial<ContextMenuRootProps>;
		submenuProps?: Partial<ContextMenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<ContextMenuSubmenuTriggerProps>;
	} = $props();
</script>

<ContextMenu.Root {...rootProps}>
	<ContextMenu.Trigger data-testid="trigger">Surface</ContextMenu.Trigger>
	<ContextMenu.Portal>
		<ContextMenu.Positioner>
			<ContextMenu.Popup data-testid="root-popup">
				<ContextMenu.SubmenuRoot {...submenuProps}>
					<ContextMenu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}>
						More options
					</ContextMenu.SubmenuTrigger>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup data-testid="submenu-popup">
								<ContextMenu.Item data-testid="submenu-item">Deep action</ContextMenu.Item>
							</ContextMenu.Popup>
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.SubmenuRoot>
			</ContextMenu.Popup>
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
