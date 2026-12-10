<!--
  A filterable menu with one list (the inline `Menu.FilterProvider` > `Menu.Root` trees in
  MenuFilterRoot.test.tsx). `renderId` renders the item through a `render` element carrying that
  id; `before` and `after` add inputs around the menu.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderProps,
		MenuListProps,
		MenuPopupProps,
		MenuRootProps,
	} from "#lib/components/menu/menu-types.js";

	interface Item {
		text: string;
		props?: Record<string, unknown>;
		renderId?: string;
	}

	let {
		providerProps = {},
		rootProps = {},
		popupProps = {},
		listProps = {},
		items = [],
		trigger = true,
		inputLabel = "Filter actions",
		clearLabel,
		before = false,
		after = false,
	}: {
		providerProps?: Partial<MenuFilterProviderProps>;
		rootProps?: Partial<MenuRootProps>;
		popupProps?: Partial<MenuPopupProps>;
		listProps?: Partial<MenuListProps>;
		items?: Item[];
		trigger?: boolean;
		inputLabel?: string;
		clearLabel?: string;
		before?: boolean;
		after?: boolean;
	} = $props();
</script>

{#if before}<input />{/if}
<Menu.FilterProvider {...providerProps}>
	<Menu.Root {...rootProps}>
		{#if trigger}<Menu.Trigger>Actions</Menu.Trigger>{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup {...popupProps}>
					<Menu.Input aria-label={inputLabel} />
					{#if clearLabel}<Menu.Clear aria-label={clearLabel} />{/if}
					<Menu.List {...listProps}>
						{#each items as item, index (index)}
							{#if item.renderId}
								<Menu.Item {...item.props}>
									{#snippet render({ props, children })}
										<div {...props} id={item.renderId}>{@render children?.()}</div>
									{/snippet}
									{item.text}
								</Menu.Item>
							{:else}
								<Menu.Item {...item.props}>{item.text}</Menu.Item>
							{/if}
						{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
{#if after}<input data-testid="after" />{/if}
