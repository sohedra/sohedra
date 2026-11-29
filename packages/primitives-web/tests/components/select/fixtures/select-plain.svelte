<!--
  A select whose trigger and items hold plain text, with no Select.Value or Select.ItemText, and,
  with `portal` false, no Portal. The demo always renders both parts, which an aligned popup lines
  up with each other, and a Portal, outside of which a closed select's Positioner stays mounted.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type {
		SelectListProps,
		SelectPopupProps,
		SelectPositionerProps,
		SelectTriggerProps,
	} from "#lib/components/select/select-types.js";

	let {
		open,
		defaultValue,
		modal = true,
		portal = true,
		triggerProps = {},
		positionerProps = {},
		popupProps = {},
		listProps,
		scrollArrows = false,
		items,
	}: {
		/** Whether the popup is open; it stays as given whatever the select writes. */
		open?: boolean;
		defaultValue?: string;
		/** Whether the select is modal. */
		modal?: boolean;
		/** Puts the Positioner in a Portal. */
		portal?: boolean;
		triggerProps?: Partial<SelectTriggerProps> & Record<symbol, unknown>;
		positionerProps?: Partial<SelectPositionerProps> & Record<symbol, unknown>;
		popupProps?: Partial<SelectPopupProps> & Record<symbol, unknown>;
		/** Select.List's props (`data-testid="list"`); the items render inside a List when given. */
		listProps?: Partial<SelectListProps> & Record<symbol, unknown>;
		/** Kept-mounted scroll arrows (`data-testid="scroll-up"`, `"scroll-down"`) around the items. */
		scrollArrows?: boolean;
		/** Each item's value and text. */
		items: { value: string; text: string }[];
	} = $props();
</script>

{#snippet itemList()}
	{#each items as item (item.value)}<Select.Item value={item.value}>{item.text}</Select.Item>{/each}
{/snippet}

{#snippet positioned()}
	<Select.Positioner data-testid="positioner" {...positionerProps}>
		<Select.Popup data-testid="popup" {...popupProps}>
			{#if scrollArrows}<Select.ScrollUpArrow data-testid="scroll-up" keepMounted />{/if}
			{#if listProps}
				<Select.List data-testid="list" {...listProps}>{@render itemList()}</Select.List>
			{:else}
				{@render itemList()}
			{/if}
			{#if scrollArrows}<Select.ScrollDownArrow data-testid="scroll-down" keepMounted />{/if}
		</Select.Popup>
	</Select.Positioner>
{/snippet}

<Select.Root bind:open={() => open ?? false, () => {}} {defaultValue} {modal}>
	<Select.Trigger {...triggerProps}>Trigger</Select.Trigger>
	{#if portal}
		<Select.Portal>{@render positioned()}</Select.Portal>
	{:else}
		{@render positioned()}
	{/if}
</Select.Root>
