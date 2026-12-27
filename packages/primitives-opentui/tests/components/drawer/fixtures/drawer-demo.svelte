<!-- An app that a drawer indents, and what happened to the drawer. -->
<script lang="ts">
	import {
		Drawer,
		type DrawerPopupProps,
		type DrawerRootProps,
		type DrawerSnapPoint,
	} from "../../../../src/index.js";

	let {
		log = [],
		viewport = true,
		keepMounted = false,
		popup: look = { height: 16 },
		snapPoint = $bindable(),
		...root
	}: {
		log?: string[];
		viewport?: boolean;
		keepMounted?: boolean;
		popup?: DrawerPopupProps;
	} & DrawerRootProps = $props();

	const heard = (point: DrawerSnapPoint | null, { reason }: { reason: string }) =>
		void log.push(`snap:${point}:${reason}`);
</script>

{#snippet popup()}
	<Drawer.Popup id="popup" border {...look}>
		<Drawer.Title id="title"><text>Share</text></Drawer.Title>
		<Drawer.Content><text>Pick who sees it.</text></Drawer.Content>
		<Drawer.Close id="close"><text>Done</text></Drawer.Close>
	</Drawer.Popup>
{/snippet}

<Drawer.Provider>
	<Drawer.IndentBackground id="background" />
	<Drawer.Indent id="indent">
		<Drawer.Root
			bind:snapPoint
			onSnapPointChange={heard}
			onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
			{...root}
		>
			<Drawer.Trigger id="trigger"><text>Share</text></Drawer.Trigger>
			<Drawer.Portal {keepMounted}>
				<Drawer.Backdrop id="backdrop" />
				{#if viewport}
					<Drawer.Viewport id="viewport" justifyContent="flex-end"
						>{@render popup()}</Drawer.Viewport
					>
				{:else}
					{@render popup()}
				{/if}
			</Drawer.Portal>
		</Drawer.Root>
	</Drawer.Indent>
</Drawer.Provider>
