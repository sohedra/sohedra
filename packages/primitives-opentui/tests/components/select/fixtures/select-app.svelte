<script lang="ts" module>
	import type { SelectItemProps } from "../../../../src/index.js";

	/** One item: its value, the text it shows and props of its own. */
	export interface AppItem {
		value: unknown;
		label: string;
		props?: Partial<SelectItemProps>;
	}
</script>

<script lang="ts">
	import type { Snippet } from "svelte";

	import {
		Button,
		Select,
		type SelectBackdropProps,
		type SelectItemIndicatorProps,
		type SelectListProps,
		type SelectPopupProps,
		type SelectPositionerProps,
		type SelectRootActions,
		type SelectRootProps,
		type SelectTriggerProps,
		type SelectValueProps,
	} from "../../../../src/index.js";

	type RootProps = Omit<
		SelectRootProps<unknown, boolean>,
		"itemToStringLabel" | "itemToStringValue" | "isItemEqualToValue" | "onItemHighlighted"
	> & {
		itemToStringLabel?(item: unknown): string;
		itemToStringValue?(item: unknown): string;
		isItemEqualToValue?(item: unknown, value: unknown): boolean;
		onItemHighlighted?(value: unknown, details: { reason: string; index: number }): void;
	};

	let {
		log = [],
		value: givenValue,
		open: givenOpen,
		keepsValue = false,
		keepsOpen = false,
		root = {},
		trigger = {},
		shown = {},
		format,
		backdrop,
		positioner = {},
		popup = {},
		list = {},
		inList = true,
		indicator = {},
		items = [
			{ value: "apple", label: "Apple" },
			{ value: "banana", label: "Banana" },
			{ value: "cherry", label: "Cherry" },
		],
		groups,
		inPlace = false,
		popupButton = false,
		removable = false,
		mounted = true,
		top = 0,
		footer,
	}: {
		log?: string[];
		/** The value the app holds. */
		value?: unknown;
		/** Whether the popup is open, as the app holds it. */
		open?: boolean;
		/** The app drops what the select writes to `value`. */
		keepsValue?: boolean;
		/** The app drops what the select writes to `open`. */
		keepsOpen?: boolean;
		root?: RootProps;
		trigger?: Partial<SelectTriggerProps>;
		shown?: Partial<SelectValueProps>;
		/** What Select.Value's children say of a value. */
		format?: (value: unknown) => string;
		backdrop?: Partial<SelectBackdropProps>;
		positioner?: Partial<SelectPositionerProps>;
		popup?: Partial<SelectPopupProps>;
		list?: Partial<SelectListProps>;
		/** Whether the items are in a Select.List. */
		inList?: boolean;
		indicator?: Partial<SelectItemIndicatorProps>;
		items?: AppItem[];
		groups?: { name: string; items: AppItem[] }[];
		/** Keys the items by position, so an item given another value stays in place. */
		inPlace?: boolean;
		/** A button in the popup, above the items. */
		popupButton?: boolean;
		/** A button in each item. */
		removable?: boolean;
		mounted?: boolean;
		/** Rows above the select. */
		top?: number;
		footer?: Snippet;
	} = $props();

	const valueGiven = $derived(givenValue);
	const openGiven = $derived(givenOpen);
	let value = $derived(valueGiven);
	let open = $derived(openGiven);
	let actions: SelectRootActions | undefined = $state();

	export const close = () => actions?.close();
	export const unmount = () => actions?.unmount();
	export const setOpen = (next: boolean) => void (open = next);
	/** The value the app holds now. */
	export const heldValue = () => value;
	export const setValue = (next: unknown) => void (value = next);
</script>

{#snippet formatted(current: unknown)}{format?.(current)}{/snippet}

{#snippet item({ value: itemValue, label, props }: AppItem)}
	<Select.Item id={`item ${label}`} value={itemValue} flexDirection="row" {...props}>
		{#snippet children({ state })}
			<text fg={state.disabled ? "gray" : "white"}>{state.highlighted ? "› " : "  "}</text>
			<Select.ItemText>{label}</Select.ItemText>
			<Select.ItemIndicator {...indicator}><text marginLeft={1}>✓</text></Select.ItemIndicator>
			{#if removable}
				<Button
					id={`remove ${label}`}
					marginLeft={1}
					onPress={() => void log.push(`removed:${label}`)}
				>
					<text>[x]</text>
				</Button>
			{/if}
		{/snippet}
	</Select.Item>
{/snippet}

{#snippet itemList(entries: AppItem[])}
	{#if inPlace}
		{#each entries as entry, index (index)}{@render item(entry)}{/each}
	{:else}
		{#each entries as entry (entry.value)}{@render item(entry)}{/each}
	{/if}
{/snippet}

{#snippet content()}
	{#if groups}
		{#each groups as group, index (group.name)}
			{#if index > 0}
				<Select.Separator height={1}><text>----</text></Select.Separator>
			{/if}
			<Select.Group>
				<Select.GroupLabel><text>{group.name}</text></Select.GroupLabel>
				{@render itemList(group.items)}
			</Select.Group>
		{/each}
	{:else}
		{@render itemList(items)}
	{/if}
{/snippet}

<box id="page" width="100%" height="100%" alignItems="flex-start" paddingTop={top}>
	<Button id="before" onPress={() => void log.push("pressed:before")}><text>Before</text></Button>
	{#if mounted}
		<Select.Root
			bind:this={actions}
			bind:value={() => value, (next) => !keepsValue && (value = next)}
			bind:open={() => open, (next) => !keepsOpen && (open = next)}
			{...root}
			onValueChange={(next, details) => {
				log.push(`${JSON.stringify(next)}:${details.reason}`);
				root.onValueChange?.(next, details);
			}}
			onOpenChange={(next, details) => {
				log.push(`${next}:${details.reason}`);
				root.onOpenChange?.(next, details);
			}}
		>
			<Select.Trigger id="trigger" border borderStyle="rounded" flexDirection="row" {...trigger}>
				<Select.Value
					id="value"
					placeholder="Pick one"
					{...shown}
					children={format ? formatted : shown.children}
				/>
				<Select.Icon id="icon" marginLeft={1}>
					{#snippet children({ state })}{state.open ? "▲" : "▼"}{/snippet}
				</Select.Icon>
			</Select.Trigger>
			<Select.Portal>
				{#if backdrop}<Select.Backdrop id="backdrop" {...backdrop} />{/if}
				<Select.Positioner id="positioner" align="start" {...positioner}>
					<Select.Popup id="popup" border borderStyle="rounded" {...popup}>
						{#if popupButton}
							<Button id="clear all" onPress={() => void log.push("pressed:clear all")}>
								<text>Clear all</text>
							</Button>
						{/if}
						{#if inList}
							<Select.List id="list" minWidth={14} {...list}>{@render content()}</Select.List>
						{:else}
							{@render content()}
						{/if}
					</Select.Popup>
				</Select.Positioner>
			</Select.Portal>
		</Select.Root>
	{/if}
	<Button id="after" marginTop={8} onPress={() => void log.push("pressed:after")}>
		<text>After</text>
	</Button>
	{@render footer?.()}
</box>
