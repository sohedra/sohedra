<!-- A menu of files' actions over a page, and what happened. -->
<script lang="ts">
	import {
		Button,
		keepPage,
		Menu,
		type MenuItemProps,
		type MenuRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["Copy", "Cut", "Paste", "Delete"],
		item = {},
		...root
	}: {
		log?: string[];
		names?: string[];
		item?: MenuItemProps;
	} & MenuRootProps = $props();
</script>

{#snippet items()}
	{#each names as name (name)}
		<Menu.Item
			data-testid={name}
			label={name}
			disabled={name === "Paste"}
			ontap={() => void log.push(name)}
			{...item}><text>{name}</text></Menu.Item
		>
	{/each}
{/snippet}

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Menu.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)} {...root}>
		<Menu.Trigger data-testid="trigger"><text>File</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Backdrop data-testid="backdrop" />
			<Menu.Positioner data-testid="positioner" align="start">
				<Menu.Popup data-testid="popup">
					<Menu.List data-testid="list">{@render items()}</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<Button data-testid="other" ontap={() => void log.push("other")}><text>Other</text></Button>
</scroll-view>
