<!--
  The canonical Menu from all its parts, one props object per part; an optional part renders when
  its props are given. `providerProps` makes it filterable. The app holds `open` and the query.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuArrowProps,
		MenuBackdropProps,
		MenuCheckboxItemProps,
		MenuClearProps,
		MenuEmptyProps,
		MenuFilterProviderProps,
		MenuGroupLabelProps,
		MenuGroupProps,
		MenuInputProps,
		MenuItemProps,
		MenuListProps,
		MenuListState,
		MenuPopupProps,
		MenuPopupState,
		MenuPortalProps,
		MenuPositionerProps,
		MenuRadioGroupProps,
		MenuRadioItemProps,
		MenuRootActions,
		MenuRootProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
		MenuTriggerProps,
		MenuViewportProps,
	} from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	/** One item: the text it shows (also its radio value), and props of its own over `itemProps`. */
	/** A menu item; `wrapped` puts its label in a `<span>`. */
	type DemoItem = {
		label: string;
		props?: Partial<MenuItemProps> & Record<string, unknown>;
		wrapped?: boolean;
	};

	let {
		open: givenOpen,
		openFixed = false,
		query: givenQuery,
		queryFixed = false,
		rootProps = {},
		triggerProps = {},
		triggerText = "Open",
		portalProps = {},
		backdropProps,
		positionerProps = {},
		popupProps = {},
		arrowProps,
		viewportProps,
		listProps,
		itemProps = {},
		items = [{ label: "Cut" }, { label: "Copy" }, { label: "Paste" }],
		groupProps,
		groupLabel,
		groupLabelProps = {},
		checkboxItems,
		checkboxItemProps = {},
		radioGroupProps,
		radioItems,
		radioItemProps = {},
		separator = false,
		submenuProps,
		submenuTriggerProps = {},
		submenuPortalProps = {},
		submenuItems = [{ label: "Bold" }, { label: "Italic" }],
		providerProps,
		inputProps = {},
		clearProps,
		emptyProps,
		empty = "No matches",
		renderedLabel = {},
		style,
		mounted = true,
		form = false,
		onsubmit,
	}: {
		/** Whether the menu is open, as the app holds it: the menu's writes update it (unless `openFixed`). */
		open?: boolean;
		/** The app keeps `open` as given: the menu's writes are dropped. */
		openFixed?: boolean;
		/** The filter's query, held as `open` is (unless `queryFixed`); with `providerProps` only. */
		query?: string;
		queryFixed?: boolean;
		/** Menu.Root's props; `open` goes through the binding instead. */
		rootProps?: Partial<MenuRootProps<unknown>>;
		triggerProps?: Partial<MenuTriggerProps> & Record<`data-${string}`, unknown>;
		triggerText?: string;
		portalProps?: Partial<MenuPortalProps>;
		/** Menu.Backdrop's props (`data-testid="backdrop"`); it renders when given. */
		backdropProps?: Partial<MenuBackdropProps>;
		positionerProps?: Partial<MenuPositionerProps> & Record<`data-${string}`, unknown>;
		popupProps?: Partial<MenuPopupProps> & Record<`data-${string}`, unknown>;
		/** Menu.Arrow's props (`data-testid="arrow"`); it renders when given. */
		arrowProps?: Partial<MenuArrowProps>;
		/** Menu.Viewport's props (`data-testid="viewport"`); the content renders inside one when given. */
		viewportProps?: Partial<MenuViewportProps>;
		/** Menu.List's props (`data-testid="list"`); the items render inside a List when given. */
		listProps?: Partial<MenuListProps> & Record<string, unknown>;
		/** The props of every item; an entry's own `props` go over them. */
		itemProps?: Partial<MenuItemProps> & Record<string, unknown>;
		items?: DemoItem[];
		/** Menu.Group's props: the items render in a group when given. */
		groupProps?: Partial<MenuGroupProps>;
		/** The group's label; a Menu.GroupLabel renders when given. */
		groupLabel?: string;
		groupLabelProps?: Partial<MenuGroupLabelProps>;
		/** Checkbox items after the items, each with its own props. */
		checkboxItems?: { label: string; props?: Partial<MenuCheckboxItemProps> }[];
		checkboxItemProps?: Partial<MenuCheckboxItemProps>;
		/** Menu.RadioGroup's props; its `radioItems` render after the checkbox items when given. */
		radioGroupProps?: Partial<MenuRadioGroupProps<unknown>>;
		radioItems?: { label: string; props?: Partial<MenuRadioItemProps> }[];
		radioItemProps?: Partial<MenuRadioItemProps>;
		/** A Menu.Separator (`data-testid="separator"`) before the submenu. */
		separator?: boolean;
		/** Menu.SubmenuRoot's props; a submenu "More" with `submenuItems` renders last when given. */
		submenuProps?: Partial<MenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps> & Record<`data-${string}`, unknown>;
		submenuPortalProps?: Partial<MenuPortalProps>;
		submenuItems?: DemoItem[];
		/** Menu.FilterProvider's props: the menu is filterable when given. */
		providerProps?: Partial<MenuFilterProviderProps>;
		inputProps?: Partial<MenuInputProps> & Record<string, unknown>;
		/** Menu.Clear's props (labelled "Clear filter"); it renders when given. */
		clearProps?: Partial<MenuClearProps>;
		/** Menu.Empty's props; it renders, showing `empty`, when given. */
		emptyProps?: Partial<MenuEmptyProps>;
		empty?: string;
		/** An `aria-label` the popup's or the list's render snippet puts on its element. */
		renderedLabel?: { popup?: string; list?: string };
		/** The style of the block around the menu, for its place on the page; it has no box without. */
		style?: string;
		/** Whether the menu renders; the Outside button stays. */
		mounted?: boolean;
		/** Puts the menu in a form (`data-testid="form"`), its Portal in the form too. */
		form?: boolean;
		/** The form's submit, after the page's navigation is prevented. */
		onsubmit?: (event: SubmitEvent) => void;
	} = $props();

	// The app's state: the menu writes it, and a new value from the test replaces it. Each given prop
	// passes through a derived first, which another prop's change leaves as it is.
	const openGiven = $derived(givenOpen);
	const queryGiven = $derived(givenQuery);
	let open = $derived(openGiven);
	let query = $derived(queryGiven);
	let formElement: HTMLFormElement | undefined = $state();
	let root: MenuRootActions | undefined = $state();

	/** Closes the menu, as Menu.Root's `close()` action. */
	export function close(): void {
		root?.close();
	}

	/** Ends the closing phase, as Menu.Root's `unmount()` action. */
	export function unmount(): void {
		root?.unmount();
	}

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = { close, unmount };
</script>

{#snippet popupRender({ props, children }: RenderSnippetProps<MenuPopupState>)}
	<div {...props} aria-label={renderedLabel.popup}>{@render children?.()}</div>
{/snippet}

{#snippet listRender({ props, children }: RenderSnippetProps<MenuListState>)}
	<div {...props} aria-label={renderedLabel.list}>{@render children?.()}</div>
{/snippet}

{#snippet itemList(entries: DemoItem[])}
	{#each entries as entry (entry.label)}
		<Menu.Item {...itemProps} {...entry.props}>
			{#if entry.wrapped}<span>{entry.label}</span>{:else}{entry.label}{/if}
		</Menu.Item>
	{/each}
{/snippet}

{#snippet entries()}
	{#if groupProps}
		<Menu.Group {...groupProps}>
			{#if groupLabel !== undefined}
				<Menu.GroupLabel {...groupLabelProps}>{groupLabel}</Menu.GroupLabel>
			{/if}
			{@render itemList(items)}
		</Menu.Group>
	{:else}
		{@render itemList(items)}
	{/if}
	{#each checkboxItems ?? [] as entry (entry.label)}
		<Menu.CheckboxItem {...checkboxItemProps} {...entry.props}>{entry.label}</Menu.CheckboxItem>
	{/each}
	{#if radioGroupProps}
		<Menu.RadioGroup {...radioGroupProps}>
			{#each radioItems ?? [] as entry (entry.label)}
				<Menu.RadioItem value={entry.label} {...radioItemProps} {...entry.props}>
					{entry.label}
				</Menu.RadioItem>
			{/each}
		</Menu.RadioGroup>
	{/if}
	{#if separator}<Menu.Separator data-testid="separator" />{/if}
	{#if submenuProps}
		<Menu.SubmenuRoot {...submenuProps}>
			<Menu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}>
				More
			</Menu.SubmenuTrigger>
			<Menu.Portal {...submenuPortalProps}>
				<Menu.Positioner>
					<Menu.Popup data-testid="submenu-popup">{@render itemList(submenuItems)}</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{/if}
{/snippet}

{#snippet content()}
	{#if providerProps}
		<Menu.Input aria-label="Filter" {...inputProps} />
		{#if clearProps}<Menu.Clear aria-label="Clear filter" {...clearProps} />{/if}
		{#if emptyProps}<Menu.Empty {...emptyProps}>{empty}</Menu.Empty>{/if}
	{/if}
	{#if listProps}
		<Menu.List
			data-testid="list"
			{...listProps}
			render={renderedLabel.list ? listRender : undefined}
		>
			{@render entries()}
		</Menu.List>
	{:else}
		{@render entries()}
	{/if}
{/snippet}

{#snippet menu()}
	<Menu.Root
		bind:this={root}
		bind:open={() => open, (next) => !openFixed && (open = next)}
		{...rootProps}
	>
		<Menu.Trigger data-testid="trigger" {...triggerProps}>{triggerText}</Menu.Trigger>
		<Menu.Portal container={form ? formElement : undefined} {...portalProps}>
			{#if backdropProps}<Menu.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
			<Menu.Positioner data-testid="positioner" {...positionerProps}>
				<Menu.Popup
					data-testid="popup"
					{...popupProps}
					render={renderedLabel.popup ? popupRender : undefined}
				>
					{#if viewportProps}
						<Menu.Viewport data-testid="viewport" {...viewportProps}>
							{@render content()}
						</Menu.Viewport>
					{:else}
						{@render content()}
					{/if}
					{#if arrowProps}<Menu.Arrow data-testid="arrow" {...arrowProps} />{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#snippet filtered()}
	{#if providerProps}
		<Menu.FilterProvider
			bind:value={() => query, (next) => !queryFixed && (query = next)}
			{...providerProps}
		>
			{@render menu()}
		</Menu.FilterProvider>
	{:else}
		{@render menu()}
	{/if}
{/snippet}

<div style={style ?? "display: contents"}>
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if form}
		<form
			data-testid="form"
			bind:this={formElement}
			onsubmit={(event) => {
				event.preventDefault();
				onsubmit?.(event);
			}}
		>
			{#if formElement}{@render filtered()}{/if}
			<button type="submit">Submit</button>
		</form>
	{:else}
		{@render filtered()}
	{/if}
</div>
<!-- Something outside the menu to focus and press (`tabindex`: WebKit's Tab skips buttons otherwise). -->
<button type="button" tabindex="0">Outside</button>
