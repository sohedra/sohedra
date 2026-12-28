<!-- A card with a context menu, which may hold a card with its own; and what happened. -->
<script lang="ts">
	import {
		ContextMenu,
		type ContextMenuPositionerProps,
		type ContextMenuRootProps,
		keepPage,
	} from "../../../../src/index.js";

	let {
		log = [],
		isNested = false,
		positioner = {},
		...root
	}: {
		log?: string[];
		isNested?: boolean;
		positioner?: ContextMenuPositionerProps;
	} & ContextMenuRootProps = $props();

	const heard =
		(name: string): ContextMenuRootProps["onOpenChange"] =>
		(open, { reason }) =>
			void log.push(`${name}:${open}:${reason}`);
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<ContextMenu.Root onOpenChange={heard("card")} {...root}>
		<ContextMenu.Trigger data-testid="card">
			<text>Card</text>
			{#if isNested}
				<ContextMenu.Root onOpenChange={heard("inner")}>
					<ContextMenu.Trigger data-testid="inner"><text>Inner</text></ContextMenu.Trigger>
				</ContextMenu.Root>
			{/if}
		</ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Backdrop data-testid="backdrop" />
			<ContextMenu.Positioner data-testid="positioner" {...positioner}>
				<ContextMenu.Popup data-testid="popup">
					<ContextMenu.Arrow data-testid="arrow" />
					<ContextMenu.Item data-testid="copy" ontap={() => void log.push("copy")}
						><text>Copy</text></ContextMenu.Item
					>
					<ContextMenu.SubmenuRoot onOpenChange={heard("share")}>
						<ContextMenu.SubmenuTrigger data-testid="share"
							><text>Share</text></ContextMenu.SubmenuTrigger
						>
						<ContextMenu.Portal>
							<ContextMenu.Positioner>
								<ContextMenu.Popup>
									<ContextMenu.Item data-testid="mail"><text>Mail</text></ContextMenu.Item>
								</ContextMenu.Popup>
							</ContextMenu.Positioner>
						</ContextMenu.Portal>
					</ContextMenu.SubmenuRoot>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
</scroll-view>
