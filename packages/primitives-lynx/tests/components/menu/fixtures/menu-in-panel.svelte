<script lang="ts">
	import { Button, Dialog, keepPage, Menu, Popover } from "../../../../src/index.js";
	import MenuEntries from "./menu-entries.svelte";
	import { FILE_AND_MORE } from "./menu-page.svelte";

	let {
		log = [],
		panel = "popover",
		isPanelModal = false,
		modal = true,
		hasMenu = true,
		isMenuOutside = false,
	}: {
		log?: string[];
		panel?: "popover" | "dialog";
		isPanelModal?: boolean;
		modal?: boolean;
		hasMenu?: boolean;
		/** Whether the panel has only the menu's trigger, which reaches the menu on the page by its handle. */
		isMenuOutside?: boolean;
	} = $props();

	const handle = Menu.createHandle();
</script>

{#snippet trigger()}
	<Menu.Trigger data-testid="trigger" {handle}><text>More</text></Menu.Trigger>
{/snippet}

{#snippet menu()}
	{#if hasMenu}
		<Menu.Root
			{handle}
			{modal}
			onOpenChange={(open, { reason }) => void log.push(`${open ? "open" : "close"} ${reason}`)}
		>
			{#if !isMenuOutside}{@render trigger()}{/if}
			<Menu.Portal data-testid="portal">
				<Menu.Positioner data-testid="positioner">
					<Menu.Popup class="popup" data-testid="popup">
						<MenuEntries entries={FILE_AND_MORE} {log} />
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	{/if}
{/snippet}

{#snippet file()}
	<text>notes.txt</text>
	{@render (isMenuOutside ? trigger : menu)()}
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#if panel === "popover"}
		<Popover.Root modal={isPanelModal}>
			<Popover.Trigger data-testid="panel-trigger"><text>File</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup class="panel" data-testid="panel">{@render file()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else}
		<Dialog.Root>
			<Dialog.Trigger data-testid="panel-trigger"><text>File</text></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Backdrop class="shade" />
				<Dialog.Popup class="panel" data-testid="panel">{@render file()}</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
	{#if isMenuOutside}{@render menu()}{/if}
	<Button data-testid="save" ontap={() => void log.push("save")}><text>Save</text></Button>
</scroll-view>

<style>
	:global {
		.page {
			width: 100vw;
			height: 100vh;
		}
		.panel {
			width: 320px;
			padding: 16px;
			border-radius: 16px;
			background-color: white;
		}
		.shade {
			background-color: rgba(0, 0, 0, 0.4);
		}
		.popup {
			background-color: white;
		}
		.item {
			height: 44px;
		}
	}
</style>
