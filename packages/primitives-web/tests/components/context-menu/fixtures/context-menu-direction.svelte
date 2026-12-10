<!--
  A context menu in a text direction, with two items, or (with `submenu`) an item and a "More"
  submenu holding a nested item.
-->
<script lang="ts">
	import type { ContextMenuRootProps } from "#lib/components/context-menu/context-menu-types.js";
	import { ContextMenu } from "#lib/components/context-menu/index.js";
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";

	let {
		direction,
		submenu = false,
		onOpenChange,
	}: {
		direction: "ltr" | "rtl";
		submenu?: boolean;
		onOpenChange?: ContextMenuRootProps["onOpenChange"];
	} = $props();
</script>

<DirectionProvider {direction}>
	<ContextMenu.Root {onOpenChange}>
		<ContextMenu.Trigger>Surface</ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Positioner>
				<ContextMenu.Popup>
					<ContextMenu.Item>Item 1</ContextMenu.Item>
					{#if submenu}
						<ContextMenu.SubmenuRoot>
							<ContextMenu.SubmenuTrigger>More</ContextMenu.SubmenuTrigger>
							<ContextMenu.Portal>
								<ContextMenu.Positioner>
									<ContextMenu.Popup>
										<ContextMenu.Item>Nested item</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.SubmenuRoot>
					{:else}
						<ContextMenu.Item>Item 2</ContextMenu.Item>
					{/if}
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
</DirectionProvider>
