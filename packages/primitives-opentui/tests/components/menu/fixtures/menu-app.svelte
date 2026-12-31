<script lang="ts" module>
	import type {
		MenuCheckboxItemProps,
		MenuFilterProviderProps,
		MenuItemProps,
		MenuPopupProps,
		MenuRadioGroupProps,
		MenuRadioItemProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
	} from "../../../../src/index.js";

	/** What is in a menu: an item of some kind, or a group or a submenu with `items` of its own. */
	export interface AppItem {
		label: string;
		/** Whether an item shows its text alone, and has no `label` for it. */
		bare?: boolean;
		/** @default "item", or "submenu" with `items` */
		kind?: "item" | "checkbox" | "radio" | "group" | "radio group" | "submenu" | "line";
		/** Its part's props: a submenu's are its trigger's. */
		props?: Partial<
			MenuItemProps &
				MenuCheckboxItemProps &
				MenuRadioItemProps &
				MenuRadioGroupProps<unknown> &
				MenuSubmenuTriggerProps
		>;
		items?: AppItem[];
		/** The props of a submenu's Root. */
		root?: Partial<MenuSubmenuRootProps>;
		/** The props of a submenu's Popup. */
		popup?: Partial<MenuPopupProps>;
		/** Makes a submenu filterable, with these props. */
		filter?: MenuFilterProviderProps;
		keepMounted?: boolean;
	}
</script>

<script lang="ts">
	import {
		Button,
		type ButtonProps,
		DirectionProvider,
		Menu,
		type MenuBackdropProps,
		type MenuClearProps,
		type MenuInputProps,
		type MenuListProps,
		type MenuPositionerProps,
		type MenuRootActions,
		type MenuRootProps,
		type MenuTriggerProps,
		Select,
		type TextDirection,
	} from "../../../../src/index.js";

	let {
		log = [],
		open: givenOpen,
		keepsOpen = false,
		root = {},
		trigger = {},
		portal = {},
		backdrop,
		positioner = {},
		popup = {},
		list,
		filter,
		input = {},
		hasInput = true,
		clear = {},
		onEmpty,
		items = [{ label: "Copy" }, { label: "Cut" }, { label: "Paste" }],
		direction = "ltr",
		popupButton = false,
		select = false,
		removable = false,
		onRemove,
		mounted = true,
		top = 0,
	}: {
		log?: string[];
		/** Whether the menu is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the menu writes to `open`. */
		keepsOpen?: boolean;
		root?: Partial<MenuRootProps>;
		trigger?: Partial<MenuTriggerProps>;
		portal?: { keepMounted?: boolean };
		backdrop?: Partial<MenuBackdropProps>;
		positioner?: Partial<MenuPositionerProps>;
		popup?: Partial<MenuPopupProps>;
		/** Puts the items in a Menu.List, with these props. */
		list?: Partial<MenuListProps>;
		/** Makes the menu filterable, with these props. */
		filter?: MenuFilterProviderProps;
		input?: Partial<MenuInputProps>;
		clear?: Partial<MenuClearProps>;
		/** Called as what is in Menu.Empty is made. */
		onEmpty?: () => void;
		/** Whether a filterable menu has its Input. */
		hasInput?: boolean;
		items?: AppItem[];
		direction?: TextDirection;
		/** A button in the popup, above the items. */
		popupButton?: boolean;
		/** A select in a filterable menu's popup, above the items. */
		select?: boolean;
		/** A button in each plain item. */
		removable?: boolean;
		/** What that button does for a press. */
		onRemove?: ButtonProps["onPress"];
		mounted?: boolean;
		/** Rows above the menu. */
		top?: number;
	} = $props();

	const openGiven = $derived(givenOpen);
	let open = $derived(openGiven);
	let actions: MenuRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);

	const kindOf = ({ kind, items }: AppItem) => kind ?? (items ? "submenu" : "item");
	/** What `name` calls as it opens and closes: it tells the log, then the app's own handler. */
	const told =
		(name: string, own: MenuRootProps["onOpenChange"]): MenuRootProps["onOpenChange"] =>
		(next, details) => {
			log.push(`${name}${next}:${details.reason}`);
			own?.(next, details);
		};
	const queried = (name: string, own: MenuFilterProviderProps = {}): MenuFilterProviderProps => ({
		...own,
		onValueChange(query, details) {
			log.push(`${name}"${query}":${details.reason}`);
			own.onValueChange?.(query, details);
		},
	});
</script>

{#snippet mark(state: { disabled: boolean; highlighted: boolean })}
	<text fg={state.disabled ? "gray" : "white"}>{state.highlighted ? "› " : "  "}</text>
{/snippet}

{#snippet plain({ label, bare, props }: AppItem)}
	<Menu.Item
		id={`item ${label}`}
		label={bare ? undefined : label}
		flexDirection="row"
		{...props}
		onPress={(event) => {
			props?.onPress?.(event);
			log.push(label);
		}}
	>
		{#snippet children({ state })}
			{#if !bare}{@render mark(state)}{/if}<text>{label}</text>
			{#if removable}
				<Button
					id={`remove ${label}`}
					marginLeft={1}
					onPress={(event) => {
						log.push(`remove ${label}`);
						onRemove?.(event);
					}}
				>
					<text>[x]</text>
				</Button>
			{/if}
		{/snippet}
	</Menu.Item>
{/snippet}

{#snippet checkbox({ label, props }: AppItem)}
	<Menu.CheckboxItem
		id={`item ${label}`}
		{label}
		flexDirection="row"
		{...props}
		onCheckedChange={(next, details) => {
			log.push(`${label}:${next}:${details.reason}`);
			props?.onCheckedChange?.(next, details);
		}}
	>
		{#snippet children({ state })}
			{@render mark(state)}<text>{label}</text>
			<Menu.CheckboxItemIndicator><text>✓</text></Menu.CheckboxItemIndicator>
		{/snippet}
	</Menu.CheckboxItem>
{/snippet}

{#snippet radio({ label, props }: AppItem)}
	<Menu.RadioItem id={`item ${label}`} {label} value={label} flexDirection="row" {...props}>
		{#snippet children({ state })}
			{@render mark(state)}<text>{label}</text>
			<Menu.RadioItemIndicator><text>✓</text></Menu.RadioItemIndicator>
		{/snippet}
	</Menu.RadioItem>
{/snippet}

{#snippet submenu({
	label,
	bare,
	props,
	items: inside = [],
	root: own,
	popup: inner,
	filter: by,
	keepMounted,
}: AppItem)}
	{#snippet parts()}
		<Menu.SubmenuRoot {...own} onOpenChange={told(`${label}:`, own?.onOpenChange)}>
			<Menu.SubmenuTrigger
				id={`item ${label}`}
				label={bare ? undefined : label}
				flexDirection="row"
				{...props}
			>
				{#snippet children({ state })}
					{#if !bare}{@render mark(state)}{/if}<text>{label} {state.open ? "▾" : "▸"}</text>
				{/snippet}
			</Menu.SubmenuTrigger>
			<Menu.Portal {keepMounted}>
				<Menu.Positioner id={`positioner ${label}`}>
					<Menu.Popup id={`popup ${label}`} border borderStyle="rounded" {...inner}>
						{#if by}
							<Menu.Input id={`input ${label}`} width={10} />
							<Menu.List id={`list ${label}`} width={12}>{@render contents(inside)}</Menu.List>
						{:else}
							{@render contents(inside)}
						{/if}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{/snippet}
	{#if by}
		<Menu.FilterProvider {...queried(`${label}:`, by)}>{@render parts()}</Menu.FilterProvider>
	{:else}
		{@render parts()}
	{/if}
{/snippet}

{#snippet contents(entries: AppItem[])}
	{#each entries as entry (entry.label)}
		{#if kindOf(entry) === "item"}
			{@render plain(entry)}
		{:else if kindOf(entry) === "checkbox"}
			{@render checkbox(entry)}
		{:else if kindOf(entry) === "radio"}
			{@render radio(entry)}
		{:else if kindOf(entry) === "submenu"}
			{@render submenu(entry)}
		{:else if kindOf(entry) === "line"}
			<box height={1}><text>----</text></box>
		{:else if kindOf(entry) === "group"}
			<Menu.Group id={entry.label}>
				<Menu.GroupLabel><text>{entry.label}</text></Menu.GroupLabel>
				{@render contents(entry.items ?? [])}
			</Menu.Group>
		{:else}
			<Menu.RadioGroup
				id={entry.label}
				{...entry.props}
				onValueChange={(value, details) => {
					log.push(`${entry.label}:${JSON.stringify(value)}:${details.reason}`);
					entry.props?.onValueChange?.(value, details);
				}}
			>
				<Menu.GroupLabel><text>{entry.label}</text></Menu.GroupLabel>
				{@render contents(entry.items ?? [])}
			</Menu.RadioGroup>
		{/if}
	{/each}
{/snippet}

{#snippet menu()}
	<Menu.Root
		bind:this={actions}
		bind:open={() => open, (next) => !keepsOpen && (open = next)}
		{...root}
		onOpenChange={told("", root.onOpenChange)}
	>
		<Menu.Trigger id="trigger" border borderStyle="rounded" flexDirection="row" {...trigger}>
			{#snippet children({ state })}<text>Edit {state.open ? "▲" : "▼"}</text>{/snippet}
		</Menu.Trigger>
		<Menu.Portal {...portal}>
			{#if backdrop}<Menu.Backdrop id="backdrop" {...backdrop} />{/if}
			<Menu.Positioner id="positioner" align="start" {...positioner}>
				<Menu.Popup id="popup" border borderStyle="rounded" {...popup}>
					{#if popupButton}
						<Button id="undo" onPress={() => void log.push("undo")}><text>Undo</text></Button>
					{/if}
					{#if filter}
						{#if hasInput}
							<Menu.Input id="input" width={12} {...input}>
								{#snippet render({ props, state })}
									<box flexDirection="row">
										<text id="ring">{state.highlighted ? "?" : ":"}</text>
										<input {...props} />
									</box>
								{/snippet}
							</Menu.Input>
						{/if}
						<Menu.Clear id="clear" {...clear}><text>clear</text></Menu.Clear>
						<Menu.Empty id="empty"><text {@attach () => onEmpty?.()}>Nothing</text></Menu.Empty>
						{#if select}
							<Select.Root>
								<Select.Trigger id="scope"><Select.Value placeholder="Anywhere" /></Select.Trigger>
								<Select.Portal>
									<Select.Positioner>
										<Select.Popup id="scopes">
											<Select.Item value="here"><text>Here</text></Select.Item>
										</Select.Popup>
									</Select.Positioner>
								</Select.Portal>
							</Select.Root>
						{/if}
					{/if}
					{#if filter || list}
						<Menu.List id="list" minWidth={14} {...list}>{@render contents(items)}</Menu.List>
					{:else}
						{@render contents(items)}
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start" paddingTop={top}>
	<Button id="before" onPress={() => void log.push("before")}><text>Before</text></Button>
	{#if mounted}
		<DirectionProvider {direction}>
			{#if filter}
				<Menu.FilterProvider {...queried("", filter)}>{@render menu()}</Menu.FilterProvider>
			{:else}
				{@render menu()}
			{/if}
		</DirectionProvider>
	{/if}
	<Button id="after" marginTop={12} onPress={() => void log.push("after")}>
		<text>After</text>
	</Button>
</box>
