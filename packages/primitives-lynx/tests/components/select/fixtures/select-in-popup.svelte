<script lang="ts">
	import { Button, Dialog, keepPage, Popover } from "../../../../src/index.js";
	import AppSelect, { type AppSelectProps } from "./app-select.svelte";

	let {
		log = [],
		panel = "popover",
		isPanelModal = false,
		hasOpener = false,
		hasSelect = true,
		...select
	}: AppSelectProps & {
		panel?: "popover" | "dialog";
		isPanelModal?: boolean;
		/** Whether a button of the panel's opens the select too. */
		hasOpener?: boolean;
		hasSelect?: boolean;
	} = $props();

	let isPanelOpen = $state(false);
	let isOpen = $state(false);
</script>

{#snippet filters()}
	<text class="title">Filters</text>
	{#if hasOpener}
		<Button data-testid="opener" ontap={() => (isOpen = true)}><text>Pick a color</text></Button>
		<AppSelect {log} bind:open={isOpen} {...select} />
	{:else if hasSelect}
		<AppSelect {log} {...select} />
	{/if}
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	<text data-testid="panel-state">{isPanelOpen ? "open" : "closed"}</text>
	{#if panel === "popover"}
		<Popover.Root bind:open={isPanelOpen} modal={isPanelModal}>
			<Popover.Trigger data-testid="panel-trigger"><text>Filter</text></Popover.Trigger>
			<Popover.Portal>
				<Popover.Positioner>
					<Popover.Popup class="panel" data-testid="panel">{@render filters()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else}
		<Dialog.Root bind:open={isPanelOpen}>
			<Dialog.Trigger data-testid="panel-trigger"><text>Filter</text></Dialog.Trigger>
			<Dialog.Portal>
				<Dialog.Backdrop class="shade" data-testid="shade" />
				<Dialog.Popup class="panel" data-testid="panel">{@render filters()}</Dialog.Popup>
			</Dialog.Portal>
		</Dialog.Root>
	{/if}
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
		.title {
			font-size: 18px;
		}
	}
</style>
