<script lang="ts">
	import { untrack } from "svelte";

	import {
		Button,
		type ButtonProps,
		Combobox,
		DirectionProvider,
		Input,
		type TextDirection,
		type ComboboxBackdropProps,
		type ComboboxChipProps,
		type ComboboxChipRemoveProps,
		type ComboboxClearProps,
		type ComboboxInputProps,
		type ComboboxItemIndicatorProps,
		type ComboboxItemProps,
		type ComboboxListProps,
		type ComboboxPopupProps,
		type ComboboxPortalProps,
		type ComboboxPositionerProps,
		type ComboboxRootActions,
		type ComboboxRootProps,
		type ComboboxTriggerProps,
		type ComboboxValueProps,
	} from "../../../../src/index.js";

	type Label = (item: unknown) => string;
	type RootProps = Omit<
		ComboboxRootProps<unknown, boolean>,
		| "itemToStringLabel"
		| "itemToStringValue"
		| "isItemEqualToValue"
		| "onItemHighlighted"
		| "filter"
		| "items"
	> & {
		items?: unknown;
		itemToStringLabel?: (item: never) => string;
		itemToStringValue?: (item: never) => string;
		isItemEqualToValue?: (item: never, value: never) => boolean;
		filter?: ((item: never, query: string) => boolean) | null;
		onItemHighlighted?: (value: unknown, details: { reason: string; index: number }) => void;
	};

	let {
		log = [],
		items = ["Apple", "Banana", "Cherry"],
		value: givenValue,
		open: givenOpen,
		inputValue: givenText,
		keepsValue = false,
		keepsOpen = false,
		keepsText = false,
		root = {},
		inside = false,
		grouped = true,
		groupButton = false,
		chips = false,
		chip = {},
		chipRemove = {},
		input = {},
		trigger = {},
		triggerButton = false,
		clear = {},
		shown = {},
		portal = {},
		positioner = {},
		popup = {},
		list = {},
		indicator = {},
		rendered,
		label = (item) =>
			typeof item === "object" && item !== null && "label" in item ? `${item.label}` : `${item}`,
		valueFor = (item) => item,
		itemProps = () => ({}),
		removable = false,
		remove = {},
		noted = false,
		onClosed,
		popupButton = false,
		popupField = false,
		empty = true,
		status = false,
		mounted = true,
		hasInput = true,
		hasTrigger = true,
		top = 0,
		direction = "ltr",
		backdrop,
		arrow = false,
	}: {
		log?: string[];
		/** What the Root gets as `items`: texts, objects, groups of them or a collection. */
		items?: unknown;
		/** The value the app holds. */
		value?: unknown;
		/** Whether the popup is open, as the app holds it. */
		open?: boolean;
		/** The text the app holds. */
		inputValue?: string;
		/** The app drops what the combobox writes to `value`. */
		keepsValue?: boolean;
		/** The app drops what the combobox writes to `open`. */
		keepsOpen?: boolean;
		/** The app drops what the combobox writes to `inputValue`. */
		keepsText?: boolean;
		root?: RootProps;
		/** Whether the input is in the popup, which the trigger opens. */
		inside?: boolean;
		/** Whether the input and its buttons are in a Combobox.InputGroup. */
		grouped?: boolean;
		/** A button of the app beside the input. */
		groupButton?: boolean;
		/** Whether each value has a chip beside the input. */
		chips?: boolean;
		chip?: Partial<ComboboxChipProps>;
		chipRemove?: Partial<ComboboxChipRemoveProps>;
		input?: Partial<ComboboxInputProps>;
		trigger?: Partial<ComboboxTriggerProps>;
		/** A button in the trigger. */
		triggerButton?: boolean;
		clear?: Partial<ComboboxClearProps>;
		shown?: Partial<ComboboxValueProps>;
		portal?: Partial<ComboboxPortalProps>;
		positioner?: Partial<ComboboxPositionerProps>;
		popup?: Partial<ComboboxPopupProps>;
		list?: Partial<ComboboxListProps>;
		indicator?: Partial<ComboboxItemIndicatorProps>;
		/** Items the app renders one by one, without the Root's `items`. */
		rendered?: unknown[];
		label?: Label;
		/** The value of an item of a collection. */
		valueFor?: (item: unknown) => unknown;
		itemProps?: (label: string) => Partial<ComboboxItemProps>;
		/** A button in each item. */
		removable?: boolean;
		remove?: Partial<ButtonProps>;
		/** A text field in each item. */
		noted?: boolean;
		/** Runs in an effect of the app once `open` is false. */
		onClosed?: () => void;
		/** A button in the popup, below the items. */
		popupButton?: boolean;
		/** A text field in the popup, below the items. */
		popupField?: boolean;
		empty?: boolean;
		status?: boolean;
		mounted?: boolean;
		hasInput?: boolean;
		hasTrigger?: boolean;
		/** Rows above the combobox. */
		top?: number;
		direction?: TextDirection;
		backdrop?: Partial<ComboboxBackdropProps>;
		/** Whether the popup has an arrow. */
		arrow?: boolean;
	} = $props();

	const valueGiven = $derived(givenValue);
	const openGiven = $derived(givenOpen);
	const textGiven = $derived(givenText);
	let value = $derived(valueGiven);
	let open = $derived(openGiven);
	let text = $derived(textGiven);
	let actions: ComboboxRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);
	/** What the app holds now. */
	export const held = () => ({ value, open, text });

	$effect(() => {
		if (open === false) {
			untrack(() => onClosed?.());
		}
	});

	interface Group {
		name: string;
		items: unknown[];
	}
	const isGroup = (item: unknown): item is Group =>
		typeof item === "object" && item !== null && "items" in item && "name" in item;
</script>

{#snippet field()}
	{#if hasInput}<Combobox.Input id="input" width={12} placeholder="Fruit" {...input} />{/if}
{/snippet}

{#snippet itemOf(item: unknown, name = label(item))}
	<Combobox.Item
		id={`item ${name}`}
		value={valueFor(item)}
		flexDirection="row"
		{...itemProps(name)}
	>
		{#snippet children({ state })}
			<text fg={state.disabled ? "gray" : "white"}>{name}{state.highlighted ? " ›" : ""}</text>
			<Combobox.ItemIndicator {...indicator}><text marginLeft={1}>✓</text></Combobox.ItemIndicator>
			{#if noted}<Input id={`note ${name}`} width={5} />{/if}
			{#if removable}
				<Button
					id={`remove ${name}`}
					marginLeft={1}
					onPress={() => void log.push(`removed:${name}`)}
					{...remove}
				>
					<text>[x]</text>
				</Button>
			{/if}
		{/snippet}
	</Combobox.Item>
{/snippet}

{#snippet controls()}
	{#if chips}
		<Combobox.Chips id="chips" flexDirection="row" gap={1}>
			<Combobox.Value>
				{#snippet children(values: unknown)}
					{#each values as unknown[] as each (each)}
						<Combobox.Chip id={`chip ${label(each)}`} flexDirection="row" flexShrink={0} {...chip}>
							<text>{label(each)}</text>
							<Combobox.ChipRemove id={`unchip ${label(each)}`} {...chipRemove}>
								<text>x</text>
							</Combobox.ChipRemove>
						</Combobox.Chip>
					{/each}
				{/snippet}
			</Combobox.Value>
			{#if !inside}{@render field()}{/if}
		</Combobox.Chips>
	{:else if !inside}
		{@render field()}
	{/if}
	{#if hasTrigger}
		<Combobox.Trigger id="trigger" flexDirection="row" {...trigger}>
			{#if inside}<Combobox.Value id="value" placeholder="Pick one" {...shown} />{/if}
			<Combobox.Icon id="icon" />
			{#if triggerButton}
				<Button id="info" onPress={() => void log.push("pressed:info")}><text>[i]</text></Button>
			{/if}
		</Combobox.Trigger>
	{/if}
	<Combobox.Clear id="clear" {...clear} />
	{#if groupButton}
		<Button id="help" onPress={() => void log.push("pressed:help")}><text>?</text></Button>
	{/if}
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start" paddingTop={top}>
	<Button id="before" onPress={() => void log.push("pressed:before")}><text>Before</text></Button>
	{#if mounted}
		<DirectionProvider {direction}>
			<Combobox.Root
				bind:this={actions}
				bind:value={() => value, (next) => !keepsValue && (value = next)}
				bind:open={() => open, (next) => !keepsOpen && (open = next)}
				bind:inputValue={() => text, (next) => !keepsText && (text = next as string)}
				items={(rendered ? undefined : items) as unknown[] | undefined}
				{...root as ComboboxRootProps<unknown, boolean>}
				onValueChange={(next, details) => {
					log.push(`${JSON.stringify(next)}:${details.reason}`);
					root.onValueChange?.(next, details);
				}}
				onOpenChange={(next, details) => {
					log.push(`${next}:${details.reason}`);
					root.onOpenChange?.(next, details);
				}}
			>
				{#if grouped}
					<Combobox.InputGroup id="group" flexDirection="row" width={30} gap={1}>
						{@render controls()}
					</Combobox.InputGroup>
				{:else}
					<box flexDirection="row" gap={1}>{@render controls()}</box>
				{/if}
				<Combobox.Portal id="portal" {...portal}>
					{#if backdrop}<Combobox.Backdrop id="backdrop" {...backdrop} />{/if}
					<Combobox.Positioner id="positioner" align="start" {...positioner}>
						<Combobox.Popup id="popup" border {...popup}>
							{#if inside}{@render field()}{/if}
							{#if empty}
								<Combobox.Empty id="empty"><text>Nothing</text></Combobox.Empty>
							{/if}
							{#if status}
								<Combobox.Status id="status"><text>Loading</text></Combobox.Status>
							{/if}
							<Combobox.List id="list" minWidth={16} {...list}>
								{#if rendered}
									{#each rendered as item, index (index)}{@render itemOf(item)}{/each}
								{:else}
									<Combobox.Collection>
										{#snippet children(item: unknown)}
											{#if isGroup(item)}
												<Combobox.Group id={`group ${item.name}`} items={item.items}>
													<Combobox.GroupLabel><text>{item.name}:</text></Combobox.GroupLabel>
													<Combobox.Collection>
														{#snippet children(inner: unknown)}{@render itemOf(inner)}{/snippet}
													</Combobox.Collection>
												</Combobox.Group>
											{:else}
												{@render itemOf(item)}
											{/if}
										{/snippet}
									</Combobox.Collection>
								{/if}
							</Combobox.List>
							{#if arrow}
								<Combobox.Arrow id="arrow" width={1} height={1}><text>^</text></Combobox.Arrow>
							{/if}
							{#if popupField}<Input id="note" width={10} />{/if}
							{#if popupButton}
								<Button id="add" onPress={() => void log.push("pressed:add")}>
									<text>Add one</text>
								</Button>
							{/if}
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		</DirectionProvider>
	{/if}
	<Button id="after" marginTop={10} onPress={() => void log.push("pressed:after")}>
		<text>After</text>
	</Button>
</box>
