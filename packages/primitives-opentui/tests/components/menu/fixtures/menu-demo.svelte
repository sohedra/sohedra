<!-- A menu of files' actions over a page, and what happened. -->
<script lang="ts">
	import {
		Button,
		Menu,
		type MenuItemProps,
		type MenuPopupProps,
		type MenuRootProps,
		type MenuTriggerProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		names = ["Copy", "Cut", "Paste", "Delete"],
		item = {},
		trigger = {},
		isRemovable = false,
		isList = false,
		popup = {},
		isBackdrop = true,
		...root
	}: {
		log?: string[];
		names?: string[];
		item?: MenuItemProps;
		trigger?: MenuTriggerProps;
		/** Whether each item has a button in it. */
		isRemovable?: boolean;
		/** Whether the items are in a Menu.List. */
		isList?: boolean;
		popup?: MenuPopupProps;
		isBackdrop?: boolean;
	} & MenuRootProps = $props();
</script>

{#snippet items()}
	{#each names as name (name)}
		<Menu.Item
			id={name}
			label={undefined}
			disabled={name === "Paste"}
			onPress={() => void log.push(name)}
			{...item}
			><text>{name}</text>{#if isRemovable}<Button
					id={`remove ${name}`}
					onPress={() => void log.push(`remove ${name}`)}><text>[x]</text></Button
				>{/if}</Menu.Item
		>
	{/each}
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Menu.Root onOpenChange={(open, { reason }) => void log.push(`${open}:${reason}`)} {...root}>
		<Menu.Trigger id="trigger" {...trigger}><text>File</text></Menu.Trigger>
		<Menu.Portal>
			{#if isBackdrop}<Menu.Backdrop id="backdrop" />{/if}
			<Menu.Positioner id="positioner" align="start">
				<Menu.Popup id="popup" {...popup}>
					{#if isList}
						<Menu.List id="list" width={popup.width ? undefined : 10}>{@render items()}</Menu.List>
					{:else}
						{@render items()}
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<Button id="other" onPress={() => void log.push("other")}><text>Other</text></Button>
</box>
