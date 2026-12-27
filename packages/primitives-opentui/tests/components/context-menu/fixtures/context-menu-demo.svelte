<!-- A card with a context menu, which may hold a card with its own; and what happened. -->
<script lang="ts">
	import { ContextMenu, type ContextMenuRootProps } from "../../../../src/index.js";

	let {
		log = [],
		isNested = false,
		...root
	}: {
		log?: string[];
		isNested?: boolean;
	} & ContextMenuRootProps = $props();

	const heard =
		(name: string): ContextMenuRootProps["onOpenChange"] =>
		(open, { reason }) =>
			void log.push(`${name}:${open}:${reason}`);
</script>

<box width="100%" height="100%">
	<ContextMenu.Root onOpenChange={heard("card")} {...root}>
		<ContextMenu.Trigger id="card" width={30} height={8}>
			<text>Card</text>
			{#if isNested}
				<ContextMenu.Root onOpenChange={heard("inner")}>
					<ContextMenu.Trigger id="inner"><text>Inner</text></ContextMenu.Trigger>
				</ContextMenu.Root>
			{/if}
		</ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Backdrop id="backdrop" />
			<ContextMenu.Positioner id="positioner">
				<ContextMenu.Popup id="popup">
					<ContextMenu.Item id="copy" onPress={() => void log.push("copy")}
						><text>Copy</text></ContextMenu.Item
					>
					<ContextMenu.SubmenuRoot onOpenChange={heard("share")}>
						<ContextMenu.SubmenuTrigger id="share"><text>Share</text></ContextMenu.SubmenuTrigger>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>
									<ContextMenu.Item id="mail"><text>Mail</text></ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.SubmenuRoot>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
</box>
