<script lang="ts">
	import { Button, Dialog, keepPage, Popover } from "../../../../src/index.js";
	import AppCombobox, { type AppComboboxProps } from "./app-combobox.svelte";

	let {
		log = [],
		panel = "popover",
		...combobox
	}: AppComboboxProps & { panel?: "popover" | "dialog" } = $props();
</script>

{#snippet filters()}
	<text data-testid="title">Filters</text>
	<AppCombobox {log} {...combobox} />
{/snippet}

<scroll-view data-testid="page" class="page" onlayoutchange={keepPage}>
	{#if panel === "popover"}
		<Popover.Root>
			<Popover.Trigger data-testid="panel-trigger"><text>Filter</text></Popover.Trigger>
			<Popover.Portal data-testid="panel-portal">
				<Popover.Positioner>
					<Popover.Popup class="panel" data-testid="panel">{@render filters()}</Popover.Popup>
				</Popover.Positioner>
			</Popover.Portal>
		</Popover.Root>
	{:else}
		<Dialog.Root>
			<Dialog.Trigger data-testid="panel-trigger"><text>Filter</text></Dialog.Trigger>
			<Dialog.Portal data-testid="panel-portal">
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
			background-color: white;
		}
	}
</style>
