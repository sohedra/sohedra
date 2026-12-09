<!--
  The Menu of `popupListConformanceTests` in the MenuRoot tests: a trigger, and a Menu.List
  (the scroller) of `items` in the Popup, disabled per `disabledItems`, each with `onItemClick`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		root = {},
		items,
		disabledItems,
		onItemClick,
		scrollerStyle,
		itemStyle,
	}: {
		root?: Record<string, unknown>;
		items: readonly string[];
		disabledItems: readonly string[];
		onItemClick?: (event: MouseEvent) => void;
		scrollerStyle: string;
		itemStyle: string;
	} = $props();
</script>

<Menu.Root {...root}>
	<Menu.Trigger data-testid="trigger">Open menu</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="popup">
				<Menu.List data-testid="scroller" style={scrollerStyle}>
					{#each items as item (item)}
						<Menu.Item
							disabled={disabledItems.includes(item)}
							style={itemStyle}
							onclick={onItemClick}
						>
							<span>{item}</span>
						</Menu.Item>
					{/each}
				</Menu.List>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
