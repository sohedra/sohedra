<!--
  The canonical Select from all its parts, one props object per part; an optional part renders
  when its props are given. The app holds `value` and `open`, which the select writes back.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type {
		SelectArrowProps,
		SelectBackdropProps,
		SelectGroupLabelProps,
		SelectGroupProps,
		SelectIconProps,
		SelectItemIndicatorProps,
		SelectItemProps,
		SelectLabelProps,
		SelectListProps,
		SelectPopupProps,
		SelectPortalProps,
		SelectPositionerProps,
		SelectRootActions,
		SelectRootProps,
		SelectScrollDownArrowProps,
		SelectScrollUpArrowProps,
		SelectSeparatorProps,
		SelectTriggerProps,
		SelectTriggerState,
		SelectValueProps,
	} from "#lib/components/select/select-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	/**
	 * Select.Root's props; its value callbacks are methods, so a test's callback can take the item
	 * type it renders rather than `unknown`.
	 */
	type DemoRootProps = Omit<
		Partial<SelectRootProps<unknown, boolean>>,
		"itemToStringLabel" | "itemToStringValue" | "isItemEqualToValue"
	> & {
		itemToStringLabel?(itemValue: unknown): string;
		itemToStringValue?(itemValue: unknown): string;
		isItemEqualToValue?(itemValue: unknown, value: unknown): boolean;
	};

	/** One item: its value, the text its ItemText shows, and props of its own over `itemProps`. */
	type DemoItem = { value: unknown; label: string; props?: Partial<SelectItemProps> };

	let {
		value: givenValue,
		open: givenOpen,
		valueFixed = false,
		openFixed = false,
		rootProps = {},
		label,
		labelProps = {},
		triggerProps = {},
		triggerAs,
		valueProps = {},
		format,
		iconProps,
		portalProps = {},
		backdropProps,
		positionerProps = {},
		popupProps = {},
		popupButton,
		arrowProps,
		scrollUpArrowProps,
		scrollDownArrowProps,
		listProps,
		itemProps = {},
		indicatorProps,
		items = [
			{ value: "apple", label: "Apple" },
			{ value: "banana", label: "Banana" },
			{ value: "cherry", label: "Cherry" },
		],
		groups,
		groupProps = {},
		groupLabelProps = {},
		separator = false,
		separatorProps = {},
		inPlace = false,
		placeholder = "Pick a fruit",
		style,
		mounted = true,
		form = false,
		onsubmit,
	}: {
		/**
		 * The value the app holds, bound to the select's: the select's writes update it (unless
		 * `valueFixed`), and the app's other props changing leave it as it is.
		 */
		value?: unknown;
		/** Whether the popup is open, held as `value` is (unless `openFixed`). */
		open?: boolean;
		/** The app keeps `value` as given: the select's writes are dropped. */
		valueFixed?: boolean;
		/** The app keeps `open` as given: the select's writes are dropped. */
		openFixed?: boolean;
		/** Select.Root's props; `value` and `open` go through the bindings instead. */
		rootProps?: DemoRootProps;
		/** Select.Label's text; the label renders when given. */
		label?: string;
		labelProps?: Partial<SelectLabelProps> & Record<`data-${string}`, unknown>;
		triggerProps?: Partial<SelectTriggerProps> &
			Record<`data-${string}`, unknown> &
			Record<symbol, unknown>;
		/** Renders the trigger as a `<div>` through its `render` snippet. */
		triggerAs?: "div";
		valueProps?: Partial<SelectValueProps> & Record<`data-${string}`, unknown>;
		/** Select.Value's children: the text it shows for a value. */
		format?: (value: unknown) => string;
		/** Select.Icon's props; the icon renders when given. */
		iconProps?: Partial<SelectIconProps>;
		portalProps?: Partial<SelectPortalProps>;
		/** Select.Backdrop's props (`data-testid="backdrop"`); it renders when given. */
		backdropProps?: Partial<SelectBackdropProps>;
		positionerProps?: Partial<SelectPositionerProps> & Record<symbol, unknown>;
		popupProps?: Partial<SelectPopupProps> & Record<symbol, unknown>;
		/** A button with this text at the start of the popup, before its items. */
		popupButton?: string;
		/** Select.Arrow's props (`data-testid="arrow"`); it renders when given. */
		arrowProps?: Partial<SelectArrowProps>;
		/** Select.ScrollUpArrow's props (`data-testid="scroll-up"`); it renders when given. */
		scrollUpArrowProps?: Partial<SelectScrollUpArrowProps> & Record<`data-${string}`, unknown>;
		/** Select.ScrollDownArrow's props (`data-testid="scroll-down"`); it renders when given. */
		scrollDownArrowProps?: Partial<SelectScrollDownArrowProps> & Record<`data-${string}`, unknown>;
		/** Select.List's props (`data-testid="list"`); the items render inside a List when given. */
		listProps?: Partial<SelectListProps> & Record<symbol, unknown>;
		/** The props of every item; an entry's own `props` go over them. */
		itemProps?: Partial<SelectItemProps>;
		/** Select.ItemIndicator's props (`data-testid="indicator"`); each item renders one when given. */
		indicatorProps?: Partial<SelectItemIndicatorProps>;
		/** The items, when there are no `groups`. */
		items?: DemoItem[];
		/** Groups, each with a GroupLabel when it has a `label`, instead of `items`. */
		groups?: { label?: string; items: DemoItem[] }[];
		groupProps?: Partial<SelectGroupProps>;
		groupLabelProps?: Partial<SelectGroupLabelProps>;
		/** A Select.Separator (`data-testid="separator"`) between groups. */
		separator?: boolean;
		separatorProps?: Partial<SelectSeparatorProps>;
		/** Keys the items by position, so an item given another value updates in place. */
		inPlace?: boolean;
		/** Select.Value's placeholder. */
		placeholder?: string;
		/** The style of the block around the select, for its place on the page; it has no box without. */
		style?: string;
		/** Whether the select renders; the Outside button stays. */
		mounted?: boolean;
		/** Puts the select in a form (`data-testid="form"`) with a text field named `name`. */
		form?: boolean;
		/** The form's submit, after the page's navigation is prevented. */
		onsubmit?: (event: SubmitEvent) => void;
	} = $props();

	// The app's state: the select writes it, and a new value from the test replaces it. Each given
	// prop passes through a derived first, which another prop's change leaves as it is.
	const valueGiven = $derived(givenValue);
	const openGiven = $derived(givenOpen);
	let value = $derived(valueGiven);
	let open = $derived(openGiven);
	let root: SelectRootActions | undefined = $state();

	/** Sets the value the app holds, as its own code would, even to the one the test first gave. */
	export function setValue(next: unknown): void {
		value = next;
	}

	/** Closes the select, as Select.Root's `close()` action. */
	export function close(): void {
		root?.close();
	}

	/** Ends the closing phase, as Select.Root's `unmount()` action. */
	export function unmount(): void {
		root?.unmount();
	}

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = { close, unmount };
</script>

{#snippet formatted(current: unknown)}{format?.(current)}{/snippet}

{#snippet div({ props, children }: RenderSnippetProps<SelectTriggerState>)}
	<div {...props}>{@render children?.()}</div>
{/snippet}

{#snippet item(entry: DemoItem)}
	<Select.Item value={entry.value} {...itemProps} {...entry.props}>
		{#if indicatorProps}<Select.ItemIndicator data-testid="indicator" {...indicatorProps} />{/if}
		<Select.ItemText>{entry.label}</Select.ItemText>
	</Select.Item>
{/snippet}

{#snippet itemList(entries: DemoItem[])}
	{#if inPlace}
		{#each entries as entry, index (index)}{@render item(entry)}{/each}
	{:else}
		{#each entries as entry (entry.value)}{@render item(entry)}{/each}
	{/if}
{/snippet}

{#snippet content()}
	{#if groups}
		{#each groups as group, index (group)}
			{#if separator && index > 0}<Select.Separator
					data-testid="separator"
					{...separatorProps}
				/>{/if}
			<Select.Group {...groupProps}>
				{#if group.label !== undefined}
					<Select.GroupLabel {...groupLabelProps}>{group.label}</Select.GroupLabel>
				{/if}
				{@render itemList(group.items)}
			</Select.Group>
		{/each}
	{:else}
		{@render itemList(items)}
	{/if}
{/snippet}

{#snippet select()}
	<Select.Root
		bind:this={root}
		bind:value={() => value, (next) => !valueFixed && (value = next)}
		bind:open={() => open, (next) => !openFixed && (open = next)}
		{...rootProps}
	>
		{#if label !== undefined}<Select.Label {...labelProps}>{label}</Select.Label>{/if}
		<Select.Trigger
			data-testid="trigger"
			render={triggerAs === "div" ? div : undefined}
			{...triggerProps}
		>
			<Select.Value
				{placeholder}
				{...valueProps}
				children={format ? formatted : valueProps.children}
			/>
			{#if iconProps}<Select.Icon data-testid="icon" {...iconProps} />{/if}
		</Select.Trigger>
		<Select.Portal {...portalProps}>
			{#if backdropProps}<Select.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
			<Select.Positioner data-testid="positioner" {...positionerProps}>
				<Select.Popup data-testid="popup" {...popupProps}>
					{#if scrollUpArrowProps}
						<Select.ScrollUpArrow data-testid="scroll-up" {...scrollUpArrowProps} />
					{/if}
					{#if popupButton !== undefined}<button type="button">{popupButton}</button>{/if}
					{#if listProps}
						<Select.List data-testid="list" {...listProps}>{@render content()}</Select.List>
					{:else}
						{@render content()}
					{/if}
					{#if scrollDownArrowProps}
						<Select.ScrollDownArrow data-testid="scroll-down" {...scrollDownArrowProps} />
					{/if}
					{#if arrowProps}<Select.Arrow data-testid="arrow" {...arrowProps} />{/if}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

<div style={style ?? "display: contents"}>
	{#if !mounted}
		<!-- Unmounted. -->
	{:else if form}
		<form
			data-testid="form"
			onsubmit={(event) => {
				event.preventDefault();
				onsubmit?.(event);
			}}
		>
			<input aria-label="Name" name="name" />
			{@render select()}
		</form>
	{:else}
		{@render select()}
	{/if}
</div>
<!-- Something outside the select to focus and press. -->
<button type="button">Outside</button>
