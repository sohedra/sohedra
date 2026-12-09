<!-- The filterable menus of the MenuList tests: a Menu.FilterProvider (`autoHighlight`) around a Menu.Root (`open`, `defaultOpen`, `orientation`) with a trigger (`triggerLabel`), and a Popup… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderProps,
		MenuRootOrientation,
	} from "#lib/components/menu/menu-types.js";

	interface Item {
		label: string;
		id?: string;
		onclick?: () => void;
	}

	let {
		items,
		triggerLabel = "Actions",
		inputLabel = "Filter actions",
		autoHighlight,
		open,
		defaultOpen,
		orientation,
	}: {
		items: Item[];
		triggerLabel?: string;
		inputLabel?: string;
		autoHighlight?: MenuFilterProviderProps["autoHighlight"];
		open?: boolean;
		defaultOpen?: boolean;
		orientation?: MenuRootOrientation;
	} = $props();
</script>

<Menu.FilterProvider {autoHighlight}>
	<Menu.Root {open} {defaultOpen} {orientation}>
		<Menu.Trigger>{triggerLabel}</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label={inputLabel} />
					<Menu.List data-testid="list">
						{#each items as item (item.label)}
							<Menu.Item id={item.id} onclick={item.onclick}>{item.label}</Menu.Item>
						{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
