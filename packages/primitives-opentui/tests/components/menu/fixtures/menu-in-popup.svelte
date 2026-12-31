<script lang="ts">
	import {
		Button,
		Dialog,
		Menu,
		Popover,
		type MenuRootProps,
		type PopoverRootProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		around = "popover",
		panel = {},
		menu = {},
		backdrop = false,
		detached = false,
	}: {
		log?: string[];
		around?: "popover" | "dialog" | "submenu";
		panel?: Partial<PopoverRootProps>;
		menu?: Partial<MenuRootProps>;
		/** Whether the menu has a Backdrop of its own. */
		backdrop?: boolean;
		/** Whether only the menu's trigger is in the other popup. */
		detached?: boolean;
	} = $props();

	const handle = Menu.createHandle();
	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet trigger()}
	<Menu.Trigger id="trigger" {handle}><text>Sort</text></Menu.Trigger>
{/snippet}

{#snippet content()}
	<Menu.Root {handle} onOpenChange={told("menu")} {...menu}>
		{#if !detached}{@render trigger()}{/if}
		<Menu.Portal>
			{#if backdrop}<Menu.Backdrop />{/if}
			<Menu.Positioner side="right" align="start">
				<Menu.Popup id="popup" border>
					<Menu.Item id="item Name"><text>Name</text></Menu.Item>
					<Menu.SubmenuRoot onOpenChange={told("submenu")}>
						<Menu.SubmenuTrigger id="item Date"><text>Date</text></Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup id="popup Date">
									<Menu.Item id="item Newest"><text>Newest</text></Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	{#if around === "popover"}
		<Popover.Root defaultOpen onOpenChange={told("panel")} {...panel}>
			<Popover.Trigger id="filters"><text>Filters</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner align="start">
					<Popover.Popup id="panel" border>
						{@render (detached ? trigger : content)()}
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else if around === "submenu"}
		<Menu.Root defaultOpen onOpenChange={told("panel")}>
			<Menu.Trigger id="filters"><text>Filters</text></Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner align="start">
					<Menu.Popup>
						<Menu.SubmenuRoot defaultOpen>
							<Menu.SubmenuTrigger><text>More</text></Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup id="panel" border>{@render content()}</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{:else}
		<Dialog.Root defaultOpen onOpenChange={told("panel")}>
			<Dialog.Portal>
				<Dialog.Backdrop />
				<Dialog.Popup id="panel" position="absolute" top={2} border>
					{@render (detached ? trigger : content)()}
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	{#if detached}{@render content()}{/if}
	<Button id="outside" position="absolute" top={14} onPress={() => void log.push("outside")}>
		<text>Outside</text>
	</Button>
</box>
