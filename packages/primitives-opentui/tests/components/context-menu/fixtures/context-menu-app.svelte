<!-- A list of files, each a row with a button in it, and a context menu for all of them. -->
<script lang="ts">
	import {
		Button,
		ContextMenu,
		type ContextMenuPositionerProps,
		type ContextMenuRootActions,
		type ContextMenuRootProps,
		type ContextMenuSubmenuRootProps,
		type ContextMenuTriggerProps,
		DirectionProvider,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		root = {},
		trigger = {},
		portal = {},
		backdrop = false,
		positioner = {},
		row,
		rowTrigger = {},
		share = {},
		direction = "ltr",
		mounted = true,
		hearsPresses = false,
		width = 30,
		height = 6,
	}: {
		log?: string[];
		/** Whether the menu is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the menu writes to `open`. */
		keepsOpen?: boolean;
		root?: Partial<ContextMenuRootProps>;
		trigger?: Partial<ContextMenuTriggerProps>;
		portal?: { keepMounted?: boolean };
		/** Whether the menu has a Backdrop of its own. */
		backdrop?: boolean;
		positioner?: Partial<ContextMenuPositionerProps>;
		/** Gives the row "notes.txt" a context menu of its own, with these props. */
		row?: Partial<ContextMenuRootProps>;
		/** The props of that menu's Trigger. */
		rowTrigger?: Partial<ContextMenuTriggerProps>;
		/** The props of the submenu "Share". */
		share?: Partial<ContextMenuSubmenuRootProps>;
		direction?: TextDirection;
		/** Whether the list is there. */
		mounted?: boolean;
		/** Whether the page around it all tells the log of each press that reaches it. */
		hearsPresses?: boolean;
		width?: number;
		height?: number;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	let actions: ContextMenuRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);

	/** What a menu calls as it opens and closes: it tells the log, then the app's own handler. */
	const told =
		(
			name: string,
			own?: ContextMenuRootProps["onOpenChange"],
		): ContextMenuRootProps["onOpenChange"] =>
		(next, details) => {
			log.push(`${name}${next}:${details.reason}`);
			own?.(next, details);
		};
</script>

{#snippet file(name: string)}
	<Button id={name} onPress={() => void log.push(name)}><text>{name}</text></Button>
{/snippet}

<box
	id="page"
	width="100%"
	height="100%"
	alignItems="flex-start"
	onMouseDown={({ button }) => void (hearsPresses && log.push(`press ${button}`))}
>
	<Button id="before" onPress={() => void log.push("before")}><text>Before</text></Button>
	<DirectionProvider {direction}>
		<ContextMenu.Root
			bind:this={actions}
			bind:open={() => open, (next) => !keepsOpen && (open = next)}
			{...root}
			onOpenChange={told("", root.onOpenChange)}
		>
			{#if mounted}
				<ContextMenu.Trigger id="files" {width} {height} alignItems="flex-start" {...trigger}>
					{#snippet children({ state })}
						<text>Files{state.open ? "*" : ""}</text>
						{#if row}
							<ContextMenu.Root {...row} onOpenChange={told("row:", row.onOpenChange)}>
								<ContextMenu.Trigger id="row" width={20} {...rowTrigger}>
									{@render file("notes.txt")}
								</ContextMenu.Trigger>
								<ContextMenu.Portal>
									<ContextMenu.Positioner>
										<ContextMenu.Popup id="row popup">
											<ContextMenu.Item><text>Rename</text></ContextMenu.Item>
										</ContextMenu.Popup>
									</ContextMenu.Positioner>
								</ContextMenu.Portal>
							</ContextMenu.Root>
						{:else}
							{@render file("notes.txt")}
						{/if}
						{@render file("plan.md")}
					{/snippet}
				</ContextMenu.Trigger>
			{/if}
			<ContextMenu.Portal {...portal}>
				{#if backdrop}<ContextMenu.Backdrop id="backdrop" />{/if}
				<ContextMenu.Positioner id="positioner" {...positioner}>
					<ContextMenu.Popup id="popup" border borderStyle="rounded">
						{#each ["Copy", "Paste"] as name (name)}
							<ContextMenu.Item
								id={`item ${name}`}
								label={name}
								onPress={() => void log.push(name)}
							>
								{#snippet children({ state })}
									<text>{state.highlighted ? "› " : "  "}{name}</text>
								{/snippet}
							</ContextMenu.Item>
						{/each}
						<ContextMenu.Separator />
						<ContextMenu.Group>
							<ContextMenu.GroupLabel><text>View</text></ContextMenu.GroupLabel>
							<ContextMenu.CheckboxItem id="item Hidden" flexDirection="row" gap={1}>
								<text>Hidden files</text>
								<ContextMenu.CheckboxItemIndicator>
									<text>✓</text>
								</ContextMenu.CheckboxItemIndicator>
							</ContextMenu.CheckboxItem>
						</ContextMenu.Group>
						<ContextMenu.RadioGroup defaultValue="name">
							{#each ["name", "date"] as order (order)}
								<ContextMenu.RadioItem
									id={`item ${order}`}
									value={order}
									flexDirection="row"
									gap={1}
								>
									<text>By {order}</text>
									<ContextMenu.RadioItemIndicator><text>●</text></ContextMenu.RadioItemIndicator>
								</ContextMenu.RadioItem>
							{/each}
						</ContextMenu.RadioGroup>
						<ContextMenu.SubmenuRoot {...share} onOpenChange={told("share:")}>
							<ContextMenu.SubmenuTrigger id="item Share">
								<text>Share</text>
							</ContextMenu.SubmenuTrigger>
							<ContextMenu.Portal>
								<ContextMenu.Positioner>
									<ContextMenu.Popup id="popup Share">
										<ContextMenu.Item id="item Mail" onPress={() => void log.push("Mail")}>
											<text>Mail</text>
										</ContextMenu.Item>
									</ContextMenu.Popup>
								</ContextMenu.Positioner>
							</ContextMenu.Portal>
						</ContextMenu.SubmenuRoot>
					</ContextMenu.Popup>
				</ContextMenu.Positioner>
			</ContextMenu.Portal>
		</ContextMenu.Root>
	</DirectionProvider>
	<ContextMenu.Root onOpenChange={told("other:")}>
		<ContextMenu.Trigger id="other" width={30} height={3}><text>Trash</text></ContextMenu.Trigger>
		<ContextMenu.Portal>
			<ContextMenu.Positioner>
				<ContextMenu.Popup id="other popup">
					<ContextMenu.Item><text>Empty</text></ContextMenu.Item>
				</ContextMenu.Popup>
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
	<Button id="after" onPress={() => void log.push("after")}><text>After</text></Button>
</box>
