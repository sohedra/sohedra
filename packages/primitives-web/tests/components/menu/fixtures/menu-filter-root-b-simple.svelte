<!-- The MenuFilterRoot.test.tsx one-level filterable menus: a Menu.FilterProvider (its props are `providerProps`) around a Menu.Root (`rootProps`, `open` bindable) whose popup holds the Input,… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderProps,
		MenuPopupProps,
		MenuRootProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		providerProps = {},
		rootProps = {},
		open = $bindable(),
		triggerLabel = "Fruit",
		inputLabel = "Filter fruit",
		items = ["Apple"],
		itemProps = {},
		withClear = false,
		emptyText,
		listTestId,
		popupProps = {},
		withCloseButton = false,
		customTriggerId,
		popupRenderLabel,
	}: {
		providerProps?: Partial<MenuFilterProviderProps>;
		rootProps?: Partial<MenuRootProps>;
		open?: boolean;
		triggerLabel?: string;
		inputLabel?: string;
		items?: string[];
		itemProps?: Record<string, Record<string, unknown>>;
		withClear?: boolean;
		emptyText?: string;
		listTestId?: string;
		popupProps?: Partial<MenuPopupProps>;
		withCloseButton?: boolean;
		customTriggerId?: string;
		popupRenderLabel?: string;
	} = $props();
</script>

{#snippet content()}
	<Menu.Input aria-label={inputLabel} />
	{#if withClear}
		<Menu.Clear aria-label="Clear filter" />
	{/if}
	<Menu.List data-testid={listTestId}>
		{#each items as item (item)}
			<Menu.Item {...itemProps[item]}>{item}</Menu.Item>
		{/each}
	</Menu.List>
	{#if emptyText}
		<Menu.Empty>{emptyText}</Menu.Empty>
	{/if}
{/snippet}

{#if withCloseButton}
	<button type="button" onclick={() => (open = false)}>Close</button>
{/if}
<Menu.FilterProvider {...providerProps}>
	<Menu.Root bind:open {...rootProps}>
		{#if customTriggerId}
			<Menu.Trigger>
				{#snippet render({ props, children })}
					<button {...props} id={customTriggerId}>{@render children?.()}</button>
				{/snippet}
				{triggerLabel}
			</Menu.Trigger>
		{:else}
			<Menu.Trigger>{triggerLabel}</Menu.Trigger>
		{/if}
		<Menu.Portal>
			<Menu.Positioner>
				{#if popupRenderLabel}
					<Menu.Popup {...popupProps}>
						{#snippet render({ props, children })}
							<!-- The part can't read a snippet's attributes: it drops the trigger label itself. -->
							<section {...props} aria-labelledby={undefined} aria-label={popupRenderLabel}>
								{@render children?.()}
							</section>
						{/snippet}
						{@render content()}
					</Menu.Popup>
				{:else}
					<Menu.Popup {...popupProps}>
						{@render content()}
					</Menu.Popup>
				{/if}
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
