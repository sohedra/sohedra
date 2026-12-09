<!--
  The MenuItem test trees: a menu (root props given) with an optional "Open" trigger and a
  popup holding the given Menu.Items. An item with `nativeDisabled` renders as a disabled
  `<button>` (the `nativeButton render={<button type="button" disabled />}`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuItemProps, MenuRootProps } from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		withTrigger = false,
		items = [],
	}: {
		rootProps?: Partial<MenuRootProps>;
		withTrigger?: boolean;
		items?: { text: string; props?: Partial<MenuItemProps>; nativeDisabled?: boolean }[];
	} = $props();
</script>

<Menu.Root {...rootProps}>
	{#if withTrigger}<Menu.Trigger>Open</Menu.Trigger>{/if}
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				{#each items as item, index (index)}
					{#if item.nativeDisabled}
						<Menu.Item nativeButton {...item.props}>
							{#snippet render({ props, children })}
								<button {...props} type="button" disabled>{@render children?.()}</button>
							{/snippet}
							{item.text}
						</Menu.Item>
					{:else}
						<Menu.Item {...item.props}>{item.text}</Menu.Item>
					{/if}
				{/each}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
