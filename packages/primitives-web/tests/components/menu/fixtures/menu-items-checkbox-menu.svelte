<!--
  The MenuCheckboxItem test trees: a menu (root props given) with an optional "Open"
  trigger and a popup holding the given Menu.CheckboxItems. `keepMounted` keeps the portal
  mounted while closed.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuCheckboxItemProps, MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		withTrigger = false,
		keepMounted = false,
		items = [],
	}: {
		rootProps?: Partial<MenuRootProps>;
		withTrigger?: boolean;
		keepMounted?: boolean;
		items?: { text: string; props?: Partial<MenuCheckboxItemProps> }[];
	} = $props();
</script>

<Menu.Root {...rootProps}>
	{#if withTrigger}<Menu.Trigger>Open</Menu.Trigger>{/if}
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			<Menu.Popup>
				{#each items as item, index (index)}
					<Menu.CheckboxItem {...item.props}>{item.text}</Menu.CheckboxItem>
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
