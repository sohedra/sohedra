<script lang="ts" module>
	export const CITIES = ["Ankara", "Athens", "Berlin", "Bologna", "São Paulo"];

	export interface CityGroup {
		readonly name: string;
		readonly items: readonly string[];
	}
	/** What the app's other code reaches of the combobox. */
	export interface AppComboboxApi {
		root?: ComboboxRootActions;
		input?: LynxElement | null;
		trigger?: LynxElement | null;
	}

	export type AppComboboxProps = {
		log?: string[];
		api?: AppComboboxApi;
		items?: ComboboxItems;
		/** Whether the root knows the items. If not, the app renders all of them itself. */
		isListed?: boolean;
		/** What an item is called. */
		toName?: (item: never) => string;
		/** The value an item stands for. */
		toValue?: (item: never) => unknown;
		/** The names of the items that are off. */
		off?: readonly string[];
		/** Whether the input is in the popup, which the trigger opens. */
		isInside?: boolean;
		/** Whether the items are in rows of three. */
		hasRows?: boolean;
		/** Whether a multiple combobox shows its values as chips, around the input. */
		hasChips?: boolean;
		/** Whether it has an input: `open` for one that is there only while the popup is open. */
		hasInput?: boolean | "open";
		hasGroup?: boolean;
		hasTrigger?: boolean;
		hasBackdrop?: boolean;
		hasEmpty?: boolean;
		label?: Snippet;
		/** What a chip has beside its name and its button. */
		inChip?: Snippet<[value: unknown]>;
		/** What the group has beside the combobox's own controls. */
		inGroup?: Snippet;
		input?: ComboboxInputProps;
		group?: ComboboxInputGroupProps;
		trigger?: ComboboxTriggerProps;
		shown?: ComboboxValueProps;
		clear?: ComboboxClearProps;
		chips?: ComboboxChipsProps;
		chip?: ComboboxChipProps;
		chipRemove?: ComboboxChipRemoveProps;
		portal?: ComboboxPortalProps;
		positioner?: ComboboxPositionerProps;
		popup?: ComboboxPopupProps;
		list?: ComboboxListProps;
		item?: ComboboxItemProps;
		check?: ComboboxItemIndicatorProps;
		status?: string;
		onItemTap?: (
			name: string,
			event: Parameters<NonNullable<ComboboxItemProps["ontap"]>>[0],
		) => void;
		/** Each item has a button that removes it, in the way the app gives here. */
		remove?: (name: string) => ButtonProps;
		/** What the popup has beside the items. */
		footer?: Snippet;
	} & Omit<ComboboxRootProps<unknown, boolean>, "items">;
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import type { Snippet } from "svelte";

	import {
		Button,
		type ButtonProps,
		Combobox,
		type ComboboxChipProps,
		type ComboboxChipRemoveProps,
		type ComboboxChipsProps,
		type ComboboxClearProps,
		type ComboboxInputGroupProps,
		type ComboboxInputProps,
		type ComboboxItemIndicatorProps,
		type ComboboxItemProps,
		type ComboboxItems,
		type ComboboxListProps,
		type ComboboxPopupProps,
		type ComboboxPortalProps,
		type ComboboxPositionerProps,
		type ComboboxRootActions,
		type ComboboxRootProps,
		type ComboboxTriggerProps,
		type ComboboxValueProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		items = CITIES,
		isListed = true,
		toName = String,
		toValue = (item) => item,
		off = [],
		isInside = false,
		hasRows = false,
		hasChips = true,
		hasInput = true,
		hasGroup = true,
		hasTrigger = true,
		hasBackdrop = false,
		hasEmpty = true,
		label,
		inChip,
		inGroup,
		input = {},
		group = {},
		trigger = {},
		shown = {},
		clear = {},
		chips = {},
		chip = {},
		chipRemove = {},
		portal = {},
		positioner = {},
		popup = {},
		list = {},
		item = {},
		check = {},
		status = "Some cities",
		onItemTap,
		remove,
		footer,
		multiple,
		inline,
		onOpenChange,
		onOpenChangeComplete,
		onValueChange,
		onInputValueChange,
		open = $bindable(),
		...root
	}: AppComboboxProps = $props();

	let actions: ComboboxRootActions | undefined = $state();
	let inputElement: LynxElement | null = $state.raw(null);
	let triggerElement: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.input = inputElement;
		api.trigger = triggerElement;
	});

	// Boundary: the app names its own items, whose type a test gives.
	const name = $derived(toName as (item: unknown) => string);
	const value = $derived(toValue as (item: unknown) => unknown);
	/** Three items a row. */
	const rowsOf = (all: readonly unknown[]) =>
		all.flatMap((_, index) => (index % 3 === 0 ? [all.slice(index, index + 3)] : []));
</script>

{#snippet field()}
	{#if hasInput === "open" ? open : hasInput}
		<Combobox.Input
			class="input"
			placeholder="City"
			data-testid="input"
			bind:ref={inputElement}
			{...input}
		/>
	{/if}
{/snippet}

{#snippet row(item_: unknown)}
	<Combobox.Item
		class="item"
		value={value(item_)}
		disabled={off.includes(name(item_))}
		data-testid={name(item_)}
		ontap={(event) => onItemTap?.(name(item_), event)}
		{...item}
	>
		<Combobox.ItemIndicator class="check" data-testid={`${name(item_)}-check`} {...check}>
			<text>✓</text>
		</Combobox.ItemIndicator>
		<text>{name(item_)}</text>
		{#if remove}
			<Button data-testid={`remove ${name(item_)}`} {...remove(name(item_))}><text>×</text></Button>
		{/if}
	</Combobox.Item>
{/snippet}

{#snippet groupOf(city: CityGroup)}
	<Combobox.Group items={city.items} data-testid={city.name}>
		<Combobox.GroupLabel class="group-label"><text>{city.name}</text></Combobox.GroupLabel>
		<Combobox.Collection>
			{#snippet children(each: unknown)}{@render row(each)}{/snippet}
		</Combobox.Collection>
	</Combobox.Group>
{/snippet}

{#snippet entry(item_: unknown)}
	{#if typeof item_ === "object" && item_ !== null && "items" in item_}
		{@render groupOf(item_ as CityGroup)}
	{:else}
		{@render row(item_)}
	{/if}
{/snippet}

{#snippet body()}
	{#if isInside || inline}{@render field()}{/if}
	<Combobox.Status class="status" data-testid="status"><text>{status}</text></Combobox.Status>
	{#if hasEmpty}
		<Combobox.Empty class="empty" data-testid="empty"><text>No city</text></Combobox.Empty>
	{/if}
	<Combobox.List class="list" data-testid="list" {...list}>
		{#if hasRows}
			{#each rowsOf(items as readonly unknown[]) as pair, index (index)}
				<Combobox.Row class="row">
					{#each pair as each (each)}{@render row(each)}{/each}
				</Combobox.Row>
			{/each}
		{:else if isListed}
			<Combobox.Collection>
				{#snippet children(each: unknown)}{@render entry(each)}{/snippet}
			</Combobox.Collection>
		{:else}
			{#each items as readonly unknown[] as each (name(each))}{@render row(each)}{/each}
		{/if}
	</Combobox.List>
	{@render footer?.()}
{/snippet}

{#snippet controls()}
	{#if multiple && hasChips}
		<Combobox.Chips class="chips" data-testid="chips" {...chips}>
			<Combobox.Value>
				{#snippet children(values: unknown)}
					{#each values as readonly unknown[] as each (each)}
						<Combobox.Chip class="chip" data-testid={`chip ${String(each)}`} {...chip}>
							<text>{String(each)}</text>
							{@render inChip?.(each)}
							<Combobox.ChipRemove data-testid={`drop ${String(each)}`} {...chipRemove}>
								<text>×</text>
							</Combobox.ChipRemove>
						</Combobox.Chip>
					{/each}
				{/snippet}
			</Combobox.Value>
			{#if !isInside}{@render field()}{/if}
		</Combobox.Chips>
	{:else if !isInside}
		{@render field()}
	{/if}
	{#if hasTrigger}
		<Combobox.Trigger
			class="trigger"
			accessibility-label="Cities"
			data-testid="trigger"
			bind:ref={triggerElement}
			{...trigger}
		>
			{#if isInside}
				<Combobox.Value class="value" placeholder="Pick one" data-testid="value" {...shown} />
			{/if}
			<Combobox.Icon class="icon" data-testid="icon" />
		</Combobox.Trigger>
	{/if}
	<Combobox.Clear class="clear" accessibility-label="Clear" data-testid="clear" {...clear} />
	{@render inGroup?.()}
{/snippet}

<Combobox.Root
	bind:this={actions}
	bind:open
	items={isListed ? items : undefined}
	{multiple}
	{inline}
	onOpenChange={(open, details) => {
		log.push(`${open ? "open" : "close"} ${details.reason}`);
		onOpenChange?.(open, details);
	}}
	onOpenChangeComplete={(open) => {
		log.push(open ? "opened" : "closed");
		onOpenChangeComplete?.(open);
	}}
	onValueChange={(value, details) => {
		log.push(`${JSON.stringify(value)} ${details.reason}`);
		onValueChange?.(value, details);
	}}
	{onInputValueChange}
	{...root}
>
	<Combobox.Label class="label" data-testid="label">
		{#if label}{@render label()}{:else}<text>City</text>{/if}
	</Combobox.Label>
	{#if inline}
		{@render body()}
	{:else}
		{#if hasGroup}
			<Combobox.InputGroup class="group" data-testid="group" {...group}>
				{@render controls()}
			</Combobox.InputGroup>
		{:else}
			{@render controls()}
		{/if}
		<Combobox.Portal data-testid="portal" {...portal}>
			{#if hasBackdrop}<Combobox.Backdrop class="backdrop" data-testid="backdrop" />{/if}
			<Combobox.Positioner data-testid="positioner" align="start" {...positioner}>
				<Combobox.Popup class="popup" data-testid="popup" {...popup}>
					<Combobox.Arrow class="arrow" data-testid="arrow" />
					{@render body()}
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	{/if}
</Combobox.Root>

<style>
	:global {
		.group {
			display: flex;
			flex-direction: row;
			align-items: center;
			min-height: 48px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.group.ui-invalid {
			background-color: #ffe3e3;
		}
		.chips {
			display: flex;
			flex-direction: row;
			flex-wrap: wrap;
			flex: 1;
		}
		.chip {
			display: flex;
			flex-direction: row;
			height: 32px;
			border-radius: 8px;
			background-color: #dbe4ff;
		}
		.input {
			flex: 1;
			height: 48px;
		}
		.backdrop {
			background-color: rgba(0, 0, 0, 0.3);
		}
		.popup {
			border-radius: 16px;
			background-color: white;
			transition: opacity 150ms;
		}
		.popup.ui-starting-style,
		.popup.ui-ending-style {
			opacity: 0;
		}
		.item {
			height: 44px;
		}
		.item.ui-highlighted {
			background-color: #e6f0ff;
		}
		.item.ui-disabled {
			opacity: 0.4;
		}
		.arrow {
			width: 12px;
			height: 12px;
		}
	}
</style>
