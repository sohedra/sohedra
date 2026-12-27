<!-- An app that a drawer indents, and what happened to the drawer. -->
<script lang="ts">
	import { Drawer, type DrawerRootProps, type DrawerSnapPoint } from "../../../../src/index.js";

	let {
		log = [],
		viewport = true,
		snapPoint = $bindable(),
		...root
	}: { log?: string[]; viewport?: boolean } & DrawerRootProps = $props();

	const heard = (point: DrawerSnapPoint | null, { reason }: { reason: string }) =>
		void log.push(`snap:${point}:${reason}`);
</script>

{#snippet popup()}
	<Drawer.Popup data-testid="popup">
		<Drawer.Title data-testid="title"><text>Share</text></Drawer.Title>
		<Drawer.Content><text>Pick who sees it.</text></Drawer.Content>
		<Drawer.Close data-testid="close"><text>Done</text></Drawer.Close>
	</Drawer.Popup>
{/snippet}

<Drawer.Provider>
	<Drawer.IndentBackground data-testid="background" />
	<Drawer.Indent data-testid="indent">
		<Drawer.Root
			bind:snapPoint
			onSnapPointChange={heard}
			onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)}
			{...root}
		>
			<Drawer.Trigger data-testid="trigger"><text>Share</text></Drawer.Trigger>
			<Drawer.Portal>
				<Drawer.Backdrop data-testid="backdrop" />
				{#if viewport}
					<Drawer.Viewport data-testid="viewport">{@render popup()}</Drawer.Viewport>
				{:else}
					{@render popup()}
				{/if}
			</Drawer.Portal>
		</Drawer.Root>
	</Drawer.Indent>
</Drawer.Provider>
