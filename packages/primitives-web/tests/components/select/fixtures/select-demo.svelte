<!--
  The canonical Select: a Root, its Trigger with a Value, and Portal > Positioner > Popup with one
  Item per entry of `items`, each part with its own props object. `value` and `open` are bindable.
  `form` wraps it in a form with a text field and nothing to submit it, beside a button outside.
-->
<script lang="ts">
	import { Select } from "#lib/components/select/index.js";
	import type {
		SelectItemProps,
		SelectPopupProps,
		SelectPositionerProps,
		SelectRootProps,
		SelectTriggerProps,
	} from "#lib/components/select/select-types.js";

	let {
		value = $bindable(),
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		positionerProps = {},
		popupProps = {},
		itemProps = {},
		items = [
			{ value: "apple", label: "Apple" },
			{ value: "banana", label: "Banana" },
			{ value: "cherry", label: "Cherry" },
		],
		placeholder = "Pick a fruit",
		form = false,
		onsubmit,
	}: {
		value?: unknown;
		open?: boolean;
		rootProps?: Partial<SelectRootProps<unknown, boolean>>;
		triggerProps?: Partial<SelectTriggerProps>;
		positionerProps?: Partial<SelectPositionerProps>;
		popupProps?: Partial<SelectPopupProps>;
		itemProps?: Partial<SelectItemProps>;
		items?: { value: unknown; label: string }[];
		placeholder?: string;
		form?: boolean;
		onsubmit?: (event: SubmitEvent) => void;
	} = $props();
</script>

{#snippet select()}
	<Select.Root bind:value bind:open {...rootProps}>
		<Select.Trigger data-testid="trigger" {...triggerProps}>
			<Select.Value {placeholder} />
		</Select.Trigger>
		<Select.Portal>
			<Select.Positioner {...positionerProps}>
				<Select.Popup data-testid="popup" {...popupProps}>
					{#each items as item (item.value)}
						<Select.Item value={item.value} {...itemProps}>
							<Select.ItemText>{item.label}</Select.ItemText>
						</Select.Item>
					{/each}
				</Select.Popup>
			</Select.Positioner>
		</Select.Portal>
	</Select.Root>
{/snippet}

{#if form}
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
<button type="button">Outside</button>
