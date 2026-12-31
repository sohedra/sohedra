<!--
  A filterable Select: Select.FilterProvider around the Root, with Input, Clear and Empty in the
  popup and the items in a List. The demo stays a plain select, whose popup is the listbox.
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { Field } from "#lib/components/field/index.js";
	import { Select } from "#lib/components/select/index.js";
	import type {
		SelectClearProps,
		SelectFilterProviderProps,
		SelectInputProps,
		SelectItemProps,
		SelectListProps,
		SelectListState,
		SelectPopupProps,
		SelectPopupState,
		SelectPositionerProps,
		SelectRootProps,
		SelectTriggerProps,
	} from "#lib/components/select/select-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	/** One item: its value, the text its ItemText shows, and props of its own over `itemProps`. */
	type FilterItem = { value: unknown; label: string; props?: Partial<SelectItemProps> };

	/** Select.Root's props; its value callbacks are methods, so a test's callback takes its item type. */
	type FilterRootProps = Omit<
		Partial<SelectRootProps<unknown, boolean>>,
		"itemToStringLabel" | "itemToStringValue"
	> & {
		itemToStringLabel?(itemValue: unknown): string;
		itemToStringValue?(itemValue: unknown): string;
	};

	const COUNTRIES: FilterItem[] = [
		{ value: "au", label: "Australia" },
		{ value: "fr", label: "France" },
		{ value: "de", label: "Germany" },
		{ value: "jp", label: "Japan" },
	];

	let {
		open: givenOpen,
		openFixed = false,
		query: givenQuery,
		queryFixed = false,
		rootProps = {},
		providerProps = {},
		label = "Country",
		triggerProps = {},
		positionerProps = {},
		popupProps = {},
		inputProps = {},
		clear = true,
		clearProps = {},
		empty = "No matches",
		listProps = {},
		itemProps = {},
		items = COUNTRIES,
		groups,
		scrollArrows = false,
		nestedSelect = false,
		inDialog = false,
		inField = false,
		form = false,
		onsubmit,
		renderedLabel = {},
	}: {
		/** Whether the popup is open, bound to the Root's (unless `openFixed`). */
		open?: boolean;
		/** The app keeps `open` as given: the select's writes are dropped. */
		openFixed?: boolean;
		/** The filter query, bound to the FilterProvider's `value` (unless `queryFixed`). */
		query?: string;
		/** The app keeps `query` as given: the provider's writes are dropped. */
		queryFixed?: boolean;
		/** Select.Root's props; `open` goes through the binding instead. */
		rootProps?: FilterRootProps;
		/** Select.FilterProvider's props; `value` goes through the binding instead. */
		providerProps?: Partial<SelectFilterProviderProps>;
		/** Select.Label's text; `null` renders no label. */
		label?: string | null;
		triggerProps?: Partial<SelectTriggerProps> & Record<`data-${string}`, unknown>;
		positionerProps?: Partial<SelectPositionerProps>;
		popupProps?: Partial<SelectPopupProps> & Record<`data-${string}`, unknown>;
		/** Select.Input's props; it's named "Filter countries" unless they name it. */
		inputProps?: Partial<SelectInputProps>;
		/** Whether Select.Clear ("Clear filter") renders; `"div"` renders it as a non-native button. */
		clear?: boolean | "div";
		clearProps?: Partial<SelectClearProps>;
		/** Select.Empty's text; `null` renders no Empty. */
		empty?: string | null;
		/** Select.List's props (`data-testid="list"`). */
		listProps?: Partial<SelectListProps> & Record<`data-${string}`, unknown>;
		/** The props of every item; an entry's own `props` go over them. */
		itemProps?: Partial<SelectItemProps>;
		/**
		 * The items, also given to the Root for the trigger's label; a function renders the items it
		 * returns for the current query, as an app that filters them itself.
		 */
		items?: FilterItem[] | ((query: string) => FilterItem[]);
		/** Groups (`data-testid` each group's label, lowercased), instead of `items`. */
		groups?: { label: string; items: FilterItem[] }[];
		/** Select.ScrollUpArrow and ScrollDownArrow (`data-testid` "up" and "down") around the List. */
		scrollArrows?: boolean;
		/** A plain, open Select ("Sort", popup `data-testid="nested-popup"`) inside the popup. */
		nestedSelect?: boolean;
		/** Puts the select in an open Dialog (`data-testid="dialog"`). */
		inDialog?: boolean;
		/** Puts the select in a Field.Root labelled "Region". */
		inField?: boolean;
		/** Puts the select in a form (`data-testid="form"`) that holds the popup too, with a submit button. */
		form?: boolean;
		/** The form's submit, after the page's navigation is prevented. */
		onsubmit?: (event: SubmitEvent) => void;
		/** An `aria-label` the Popup's or the List's render snippet puts on its element. */
		renderedLabel?: { popup?: string; list?: string };
	} = $props();

	// The app's state: the select writes it, and a new value from the test replaces it.
	const openGiven = $derived(givenOpen);
	const queryGiven = $derived(givenQuery);
	let open = $derived(openGiven);
	let query = $derived(queryGiven);
	let formElement: HTMLFormElement | undefined = $state();

	const shown = $derived(typeof items === "function" ? items(query ?? "") : items);
	const rootItems = $derived(groups ? groups.flatMap((group) => group.items) : shown);
</script>

{#snippet item(entry: FilterItem)}
	<Select.Item value={entry.value} {...itemProps} {...entry.props}>
		<Select.ItemText>{entry.label}</Select.ItemText>
	</Select.Item>
{/snippet}

{#snippet popupRender({ props, children }: RenderSnippetProps<SelectPopupState>)}
	<div {...props} aria-label={renderedLabel.popup}>{@render children?.()}</div>
{/snippet}

{#snippet listRender({ props, children }: RenderSnippetProps<SelectListState>)}
	<div {...props} aria-label={renderedLabel.list}>{@render children?.()}</div>
{/snippet}

{#snippet select()}
	<Select.FilterProvider
		bind:value={() => query, (next) => !queryFixed && (query = next)}
		{...providerProps}
	>
		<Select.Root
			bind:open={() => open, (next) => !openFixed && (open = next)}
			items={rootItems.map(({ value, label }) => ({ value, label }))}
			{...rootProps}
		>
			{#if label !== null}<Select.Label>{label}</Select.Label>{/if}
			<Select.Trigger data-testid="trigger" {...triggerProps}>
				<Select.Value data-testid="value" placeholder="Pick a country" />
			</Select.Trigger>
			<Select.Portal container={form ? formElement : undefined}>
				<Select.Positioner {...positionerProps}>
					<Select.Popup
						data-testid="popup"
						{...popupProps}
						render={renderedLabel.popup ? popupRender : undefined}
					>
						<Select.Input aria-label="Filter countries" {...inputProps} />
						{#if clear === "div"}
							<Select.Clear aria-label="Clear filter" nativeButton={false} {...clearProps}>
								{#snippet render({ props })}<div {...props}></div>{/snippet}
							</Select.Clear>
						{:else if clear}
							<Select.Clear aria-label="Clear filter" {...clearProps} />
						{/if}
						{#if empty !== null}<Select.Empty>{empty}</Select.Empty>{/if}
						{#if nestedSelect}
							<Select.Root defaultOpen>
								<Select.Trigger data-testid="nested-trigger">Sort</Select.Trigger>
								<Select.Portal>
									<Select.Positioner>
										<Select.Popup data-testid="nested-popup">
											<Select.List>
												<Select.Item value="name">Name</Select.Item>
											</Select.List>
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						{/if}
						{#if scrollArrows}<Select.ScrollUpArrow data-testid="up" />{/if}
						<Select.List
							data-testid="list"
							{...listProps}
							render={renderedLabel.list ? listRender : undefined}
						>
							{#if groups}
								{#each groups as group (group.label)}
									<Select.Group data-testid={group.label.toLowerCase()}>
										<Select.GroupLabel>{group.label}</Select.GroupLabel>
										{#each group.items as entry (entry.label)}{@render item(entry)}{/each}
									</Select.Group>
								{/each}
							{:else}
								{#each shown as entry (entry.label)}{@render item(entry)}{/each}
							{/if}
						</Select.List>
						{#if scrollArrows}<Select.ScrollDownArrow data-testid="down" />{/if}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	</Select.FilterProvider>
{/snippet}

{#snippet placed()}
	{#if form}
		<form
			data-testid="form"
			bind:this={formElement}
			onsubmit={(event) => {
				event.preventDefault();
				onsubmit?.(event);
			}}
		>
			{#if formElement}{@render select()}{/if}
			<button type="submit">Submit</button>
		</form>
	{:else if inField}
		<Field.Root>
			<Field.Label>Region</Field.Label>
			{@render select()}
		</Field.Root>
	{:else}
		{@render select()}
	{/if}
{/snippet}

{#if inDialog}
	<Dialog.Root defaultOpen>
		<Dialog.Portal>
			<!-- Positioned, so it sits above the modal backdrop. -->
			<Dialog.Popup data-testid="dialog" style="position: relative">
				{@render placed()}
			</Dialog.Popup>
		</Dialog.Portal>
	</Dialog.Root>
{:else}
	{@render placed()}
{/if}
<!-- A field after the select, for Tab to reach: WebKit's Tab skips a button. -->
<input aria-label="After" />
