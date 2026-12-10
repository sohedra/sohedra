<!-- The MenuRadioItem test trees: a menu (root props given) with an optional "Open" trigger and a Menu.RadioGroup (group props given) holding the given Menu.RadioItems, in a popup unless… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuRadioGroupProps,
		MenuRadioItemProps,
		MenuRootProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		withTrigger = false,
		withPopup = true,
		keepMounted = false,
		groupProps = {},
		items = [],
	}: {
		rootProps?: Partial<MenuRootProps>;
		withTrigger?: boolean;
		withPopup?: boolean;
		keepMounted?: boolean;
		groupProps?: Partial<MenuRadioGroupProps>;
		items?: { text: string; props: MenuRadioItemProps }[];
	} = $props();
</script>

{#snippet group()}
	<Menu.RadioGroup {...groupProps}>
		{#each items as item, index (index)}
			<Menu.RadioItem {...item.props}>{item.text}</Menu.RadioItem>
		{/each}
	</Menu.RadioGroup>
{/snippet}

<Menu.Root {...rootProps}>
	{#if withTrigger}<Menu.Trigger>Open</Menu.Trigger>{/if}
	<Menu.Portal {keepMounted}>
		<Menu.Positioner>
			{#if withPopup}
				<Menu.Popup>{@render group()}</Menu.Popup>
			{:else}
				{@render group()}
			{/if}
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
