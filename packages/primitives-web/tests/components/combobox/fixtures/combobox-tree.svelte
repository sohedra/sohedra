<!-- The Combobox tree most of the combobox tests render, configurable: Root > Input (outside the popup, or inside it with a Trigger) > Portal > Positioner > Popup > List > items (from the… -->
<script lang="ts">
	import { Combobox } from "#lib/components/combobox/index.js";
	import { Input } from "#lib/components/input/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import IndexProbe from "./combobox-index-probe.svelte";
	import KeyedItems from "./combobox-keyed-items.svelte";

	interface ItemSpec {
		value: unknown;
		text: string;
		key?: unknown;
		props?: Record<string, unknown>;
	}

	let {
		rootProps = {},
		inputProps = {},
		fieldInput = false,
		withInput = true,
		inputInside = false,
		withOutside = false,
		buttons = [],
		withLabel = false,
		withProbe = false,
		withTrigger = false,
		triggerProps = {},
		withValue = false,
		withValueSpan = false,
		valueProps = {},
		withPortal = true,
		bareList = false,
		withList = true,
		portalProps = {},
		positionerProps = {},
		popupProps = {},
		popupRenderId,
		listProps = {},
		items,
		rendered,
		groups,
		keyed = false,
		indexed = false,
		itemProps = {},
		withIndicator = false,
		withClear = false,
		clearProps = {},
		withEmpty = false,
		emptyText = "No results",
		withChips = false,
		chipLabels = false,
		label = (item: unknown) => String(item),
		root = $bindable(),
	}: {
		rootProps?: Record<string, unknown>;
		inputProps?: Record<string, unknown>;
		fieldInput?: boolean;
		withInput?: boolean;
		inputInside?: boolean;
		withOutside?: boolean;
		buttons?: { testId: string; label: string; onclick: () => void }[];
		withLabel?: boolean;
		withProbe?: boolean;
		withTrigger?: boolean;
		triggerProps?: Record<string, unknown>;
		withValue?: boolean;
		withValueSpan?: boolean;
		valueProps?: Record<string, unknown>;
		withPortal?: boolean;
		bareList?: boolean;
		withList?: boolean;
		portalProps?: Record<string, unknown>;
		positionerProps?: Record<string, unknown>;
		popupProps?: Record<string, unknown>;
		popupRenderId?: string;
		listProps?: Record<string, unknown>;
		items?: readonly unknown[];
		rendered?: ItemSpec[];
		groups?: { label: string; items: string[] }[];
		keyed?: boolean;
		indexed?: boolean;
		itemProps?: Record<string, unknown>;
		withIndicator?: boolean;
		withClear?: boolean;
		clearProps?: Record<string, unknown>;
		withEmpty?: boolean;
		emptyText?: string;
		withChips?: boolean;
		chipLabels?: boolean;
		label?: (item: unknown) => string;
		root?: { close(): void; unmount(): void };
	} = $props();

	/** The root's actions (the `actionsRef`), through the component's exports. */
	export function actions() {
		if (root === undefined) {
			throw new Error("Combobox.Root isn't mounted, so it has no actions.");
		}
		return root;
	}
</script>

{#snippet item(value: unknown, text: string, props: Record<string, unknown> = {})}
	<Combobox.Item {value} {...itemProps} {...props}
		>{text}{#if withIndicator}<Combobox.ItemIndicator data-testid="indicator" />{/if}</Combobox.Item
	>
{/snippet}

{#snippet inputRender({ props }: RenderSnippetProps<unknown>)}
	<Input {...props} data-testid="input" />
{/snippet}

{#snippet popupRender({ props, children }: RenderSnippetProps<unknown>)}
	<div {...props} id={popupRenderId}>{@render children?.()}</div>
{/snippet}

{#snippet list()}
	<Combobox.List data-testid="list" {...listProps}>
		{#if groups}
			{#each groups as group (group.label)}
				<Combobox.Group>
					<Combobox.GroupLabel>{group.label}</Combobox.GroupLabel>
					{#each group.items as entry (entry)}{@render item(entry, entry)}{/each}
				</Combobox.Group>
			{/each}
		{:else if rendered}
			{#each rendered as spec, index (spec.key ?? index)}{@render item(
					spec.value,
					spec.text,
					spec.props,
				)}{/each}
		{:else if keyed}
			<KeyedItems>
				{#snippet children(entry: unknown, index: number)}{@render item(
						entry,
						label(entry),
						indexed ? { index } : {},
					)}{/snippet}
			</KeyedItems>
		{:else}
			<Combobox.Collection>
				{#snippet children(entry: unknown, index: number)}{@render item(
						entry,
						label(entry),
						indexed ? { index } : {},
					)}{/snippet}
			</Combobox.Collection>
		{/if}
	</Combobox.List>
{/snippet}

{#if withOutside}<button data-testid="outside">Outside</button>{/if}
{#each buttons as button (button.testId)}
	<button type="button" data-testid={button.testId} onclick={button.onclick}>{button.label}</button>
{/each}
<Combobox.Root
	bind:this={root}
	{items}
	{...rootProps}
	bind:open={() => rootProps.open as boolean | undefined, () => {}}
	bind:value={() => rootProps.value, () => {}}
	bind:inputValue={() => rootProps.inputValue as string | undefined, () => {}}
>
	{#if withLabel}<Combobox.Label data-testid="label">Food</Combobox.Label>{/if}
	{#if withChips}
		<Combobox.Chips data-testid="chips">
			<Combobox.Value>
				{#snippet children(value: unknown[])}
					{#each value as chip, index (index)}
						<Combobox.Chip data-testid="chip" aria-label={chipLabels ? label(chip) : undefined}
							>{label(chip)}<Combobox.ChipRemove
								data-testid="chip-remove"
								aria-label={chipLabels ? `Remove ${label(chip)}` : undefined}
							/></Combobox.Chip
						>
					{/each}
				{/snippet}
			</Combobox.Value>
			<Combobox.Input data-testid="input" {...inputProps} />
		</Combobox.Chips>
	{:else if withInput && !inputInside}
		<Combobox.Input
			data-testid="input"
			render={fieldInput ? inputRender : undefined}
			{...inputProps}
		/>
	{/if}
	{#if withValueSpan}<span data-testid="value"><Combobox.Value /></span>{/if}
	{#if withTrigger}
		<Combobox.Trigger data-testid="trigger" {...triggerProps}
			>{#if withValue}<Combobox.Value {...valueProps} />{:else}Open{/if}</Combobox.Trigger
		>
	{/if}
	{#if withClear}<Combobox.Clear data-testid="clear" {...clearProps} />{/if}
	{#if withProbe}<IndexProbe />{/if}
	{#if bareList}{@render list()}{/if}
	{#if withPortal && !bareList}
		<Combobox.Portal {...portalProps}>
			<Combobox.Positioner data-testid="positioner" {...positionerProps}>
				<Combobox.Popup
					data-testid="popup"
					render={popupRenderId === undefined ? undefined : popupRender}
					{...popupProps}
				>
					{#if withInput && inputInside}<Combobox.Input
							data-testid="input"
							render={fieldInput ? inputRender : undefined}
							{...inputProps}
						/>{/if}
					{#if withEmpty}<Combobox.Empty data-testid="empty">{emptyText}</Combobox.Empty>{/if}
					{#if withList}{@render list()}{/if}
				</Combobox.Popup>
			</Combobox.Positioner>
		</Combobox.Portal>
	{/if}
</Combobox.Root>
