<script lang="ts">
	import { keepPage, Menu } from "../../../../src/index.js";
	import AppCombobox, { type AppComboboxProps } from "./app-combobox.svelte";

	let { log = [], hasChips = false, ...combobox }: AppComboboxProps = $props();
</script>

<scroll-view data-testid="page" onlayoutchange={keepPage}>
	<Menu.Root
		defaultOpen
		onOpenChange={(open, { reason }) => void log.push(`menu ${open ? "open" : "close"} ${reason}`)}
	>
		<Menu.Trigger data-testid="menu-trigger"><text>Filter</text></Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="menu">
					<Menu.Item class="item" label="Share" data-testid="Share"><text>Share</text></Menu.Item>
					<AppCombobox
						{log}
						multiple={hasChips}
						{hasChips}
						defaultValue={hasChips ? ["Ankara", "Berlin"] : undefined}
						{...combobox}
					/>
					<Menu.Item class="item" label="Send" data-testid="Send"><text>Send</text></Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</scroll-view>
