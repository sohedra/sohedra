<!-- A context menu whose submenu is open from the start, in its own portal. -->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";

	let { onOpenChange }: { onOpenChange?: () => void } = $props();
</script>

<ContextMenu.Root {onOpenChange}>
	<ContextMenu.Trigger data-testid="trigger">Right click me</ContextMenu.Trigger>
	<ContextMenu.Portal>
		<ContextMenu.Positioner>
			<ContextMenu.Popup>
				<ContextMenu.SubmenuRoot defaultOpen>
					<ContextMenu.SubmenuTrigger>More</ContextMenu.SubmenuTrigger>
					<ContextMenu.Portal>
						<ContextMenu.Positioner>
							<ContextMenu.Popup data-testid="submenu-popup" />
						</ContextMenu.Positioner>
					</ContextMenu.Portal>
				</ContextMenu.SubmenuRoot>
			</ContextMenu.Popup>
		</ContextMenu.Positioner>
	</ContextMenu.Portal>
</ContextMenu.Root>
