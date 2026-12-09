<!--
  A context menu as a page has it: a trigger area and a menu with items, a separator, a checkbox
  item and a submenu.
-->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
</script>

<main>
	<ContextMenu.Root>
		<ContextMenu.Trigger data-testid="trigger" style="display: block; width: 200px; height: 100px">
			Right-click here
		</ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Backdrop />
			<ContextMenu.Positioner>
				<ContextMenu.Popup>
					<ContextMenu.Item>Copy</ContextMenu.Item>
					<ContextMenu.Item>Paste</ContextMenu.Item>
					<ContextMenu.Separator />
					<ContextMenu.CheckboxItem>
						<ContextMenu.CheckboxItemIndicator keepMounted />
						Spell check
					</ContextMenu.CheckboxItem>
					<ContextMenu.SubmenuRoot>
						<ContextMenu.SubmenuTrigger>More</ContextMenu.SubmenuTrigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>
									<ContextMenu.Item>Inspect</ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.SubmenuRoot>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
</main>
