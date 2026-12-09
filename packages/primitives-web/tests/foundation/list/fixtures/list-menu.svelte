<!--
  A Menu as the list under test: a trigger and a popup with one Menu.Item per entry of `items`
  (`item-<index>` test ids, an optional inline `style`), more root props in `rootProps`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		items = [{ label: "one" }, { label: "two" }, { label: "three" }],
		rootProps = {},
	}: {
		items?: { label: string; style?: string }[];
		rootProps?: Partial<MenuRootProps>;
	} = $props();
</script>

<Menu.Root {...rootProps}>
	<Menu.Trigger>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="popup">
				{#each items as item, index (item.label)}
					<Menu.Item data-testid={`item-${index}`} style={item.style}>{item.label}</Menu.Item>
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
