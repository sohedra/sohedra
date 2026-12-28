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
	}: {
		log?: string[];
		around?: "popover" | "dialog";
		panel?: Partial<PopoverRootProps>;
		menu?: Partial<MenuRootProps>;
		/** Whether the menu has a Backdrop of its own. */
		backdrop?: boolean;
	} = $props();

	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet content()}
	<Menu.Root onOpenChange={told("menu")} {...menu}>
		<Menu.Trigger id="trigger"><text>Sort</text></Menu.Trigger>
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
					<Popover.Popup id="panel" border>{@render content()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else}
		<Dialog.Root defaultOpen onOpenChange={told("panel")}>
			<Dialog.Portal>
				<Dialog.Backdrop />
				<Dialog.Popup id="panel" position="absolute" top={2} border
					>{@render content()}</Dialog.Popup
				>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	<Button id="outside" position="absolute" top={14} onPress={() => void log.push("outside")}
		><text>Outside</text></Button
	>
</box>
