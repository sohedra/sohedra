<!-- A ContextMenu as the list under test: its trigger area and one item. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
</script>

<ContextMenu.Root>
	<ContextMenu.Trigger data-testid="trigger" tabindex={0}>Right click here</ContextMenu.Trigger>
	<ContextMenu.Portal>
		<ContextMenu.Positioner>
			<ContextMenu.Popup>
				<ContextMenu.Item>Item</ContextMenu.Item>
			</ContextMenu.Popup>
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
