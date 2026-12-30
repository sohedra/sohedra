<script lang="ts">
	import type { OpenTUIElement } from "@sohedra/svelte-opentui/elements";

	import { AlertDialog, Dialog, Menu, Popover } from "../../../../src/index.js";

	let {
		log = [],
		kind = "dialog",
		isInside = false,
		isInItem = false,
	}: {
		log?: string[];
		kind?: "dialog" | "alert dialog" | "popover";
		/** Whether it is in the menu's popup, which stays open then. */
		isInside?: boolean;
		/** Whether it is in the item that opens it, in the menu that stays open. */
		isInItem?: boolean;
	} = $props();

	let open = $state(false);
	let place: OpenTUIElement | null = $state.raw(null);
	const told = (name: string) => (next: boolean, details: { reason: string }) =>
		void log.push(`${name}:${next}:${details.reason}`);
</script>

{#snippet panel()}
	{#if kind === "dialog"}
		<Dialog.Root bind:open onOpenChange={told("panel")}>
			<Dialog.Portal>
				<Dialog.Popup id="panel" position="absolute" top={10} border>
					<Dialog.Close id="done"><text>Done</text></Dialog.Close>
				</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{:else if kind === "alert dialog"}
		<AlertDialog.Root bind:open onOpenChange={told("panel")}>
			<AlertDialog.Portal>
				<AlertDialog.Popup id="panel" position="absolute" top={10} border>
					<AlertDialog.Close id="done"><text>Done</text></AlertDialog.Close>
				</AlertDialog.Popup>
			</AlertDialog.Portal>
		</AlertDialog.Root>
	{:else}
		<Popover.Root bind:open onOpenChange={told("panel")}>
			<Popover.Portal>
				<Popover.Positioner anchor={place}>
					<Popover.Popup id="panel" border>
						<Popover.Close id="done"><text>Done</text></Popover.Close>
					</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{/if}
{/snippet}

<box width="100%" height="100%" alignItems="flex-start">
	<Menu.Root onOpenChange={told("menu")}>
		<Menu.Trigger id="trigger"><text>File</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner align="start">
				<Menu.Popup id="popup">
					<Menu.Item id="item Rename" closeOnClick={!isInside} onPress={() => (open = true)}
						><text>Rename</text>
						{#if isInside && isInItem}{@render panel()}{/if}</Menu.Item
					>
					<Menu.Item id="item Delete"><text>Delete</text></Menu.Item>
					{#if isInside && !isInItem}{@render panel()}{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	<box bind:this={place} position="absolute" top={9}><text>Page</text></box>
	{#if !isInside}{@render panel()}{/if}
</box>
