<!-- An area with a context menu, below a menu of its own that isn't modal and a dialog with another area. -->
<script lang="ts">
	import { ContextMenu, Dialog, Menu } from "../../../../src/index.js";

	let { modal = false }: { log?: string[]; modal?: boolean } = $props();
</script>

{#snippet contextMenu(id: string, popup: string, item: string)}
	<ContextMenu.Root>
		<ContextMenu.Trigger {id} width={30} height={2}><text>Right click</text></ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Positioner>
				<ContextMenu.Popup id={popup}>
					<ContextMenu.Item><text>{item}</text></ContextMenu.Item>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{@render contextMenu("area", "popup", "Copy")}
	<Menu.Root {modal}>
		<Menu.Trigger id="sort"><text>Sort</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner align="start">
				<Menu.Popup id="orders">
					<Menu.Item><text>By name</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<Dialog.Root>
		<Dialog.Trigger id="rename"><text>Rename</text></Dialog.Trigger>
		<Dialog.Portal>
			<Dialog.Backdrop />
			<Dialog.Popup id="dialog" position="absolute" top={10} border>
				{@render contextMenu("in dialog", "popup in dialog", "Clear")}
				<Dialog.Close><text>OK</text></Dialog.Close>
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
</box>
