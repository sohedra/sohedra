<script lang="ts" module>
	export interface AppOption {
		readonly value: unknown;
		readonly label: string;
		readonly disabled?: boolean;
		/** The item's `label` prop, where its name isn't what it shows. */
		readonly name?: string;
	}
	export interface AppGroup {
		readonly name: string;
		readonly options: readonly AppOption[];
	}
	/** What the app's other code reaches of the select. */
	export interface AppSelectApi {
		root?: SelectRootActions;
		trigger?: LynxElement | null;
	}
	export const COLORS: readonly AppOption[] = [
		{ value: "red", label: "Red" },
		{ value: "green", label: "Green" },
		{ value: "blue", label: "Blue" },
		{ value: "black", label: "Black" },
	];

	export type AppSelectProps = {
		log?: string[];
		api?: AppSelectApi;
		/** What it asks for. */
		title?: string;
		options?: readonly AppOption[];
		/** In place of `options`. */
		groups?: readonly AppGroup[];
		/** Whether the rows are keyed by their place, so that another option takes over a row. */
		isKeyedByPlace?: boolean;
		/** Whether the select knows the names of its values. */
		isNamed?: boolean;
		hasBackdrop?: boolean;
		hasTrigger?: boolean;
		trigger?: SelectTriggerProps;
		/** The props of the part that shows the value. */
		shown?: SelectValueProps;
		backdrop?: SelectBackdropProps;
		positioner?: SelectPositionerProps;
		popup?: SelectPopupProps;
		list?: SelectListProps;
		item?: SelectItemProps;
		check?: SelectItemIndicatorProps;
		onItemTap?: (
			value: unknown,
			event: Parameters<NonNullable<SelectItemProps["ontap"]>>[0],
		) => void;
		/** Each item has a button that removes it, in the way the app gives here. */
		remove?: (option: AppOption) => ButtonProps;
		/** What the popup has beside the items. */
		footer?: Snippet;
	} & SelectRootProps<unknown, boolean>;
</script>

<script lang="ts">
	import type { LynxElement } from "@sohedra/svelte-lynx";
	import type { Snippet } from "svelte";

	import {
		Button,
		type ButtonProps,
		Select,
		type SelectBackdropProps,
		type SelectItemIndicatorProps,
		type SelectItemProps,
		type SelectListProps,
		type SelectPopupProps,
		type SelectPositionerProps,
		type SelectRootActions,
		type SelectRootProps,
		type SelectTriggerProps,
		type SelectValueProps,
	} from "../../../../src/index.js";

	let {
		log = [],
		api = {},
		title = "Color",
		options = COLORS,
		groups,
		isKeyedByPlace = false,
		isNamed = true,
		hasBackdrop = false,
		hasTrigger = true,
		trigger = {},
		shown = {},
		backdrop = {},
		positioner = {},
		popup = {},
		list = {},
		item = {},
		check = {},
		onItemTap,
		remove,
		footer,
		onOpenChange,
		onOpenChangeComplete,
		onValueChange,
		open = $bindable(),
		...root
	}: AppSelectProps = $props();

	let actions: SelectRootActions | undefined = $state();
	let triggerElement: LynxElement | null = $state.raw(null);
	$effect(() => {
		api.root = actions;
		api.trigger = triggerElement;
	});

	const all = $derived(groups ? groups.flatMap((group) => group.options) : options);
	const items = $derived(all.map(({ value, label }) => ({ value, label })));
</script>

{#snippet row(option: AppOption)}
	<Select.Item
		class="item"
		value={option.value}
		label={option.name}
		disabled={option.disabled}
		data-testid={option.label}
		ontap={(event) => onItemTap?.(option.value, event)}
		{...item}
	>
		<Select.ItemIndicator class="check" data-testid={`${option.label}-check`} {...check}>
			<text>✓</text>
		</Select.ItemIndicator>
		<Select.ItemText class="item-text">{option.label}</Select.ItemText>
		{#if remove}
			<Button class="remove" data-testid={`remove ${option.label}`} {...remove(option)}>
				<text>×</text>
			</Button>
		{/if}
	</Select.Item>
{/snippet}

<Select.Root
	bind:this={actions}
	bind:open
	items={isNamed ? items : undefined}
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
	{...root}
>
	<Select.Label class="label" data-testid="label"><text>{title}</text></Select.Label>
	{#if hasTrigger}
		<Select.Trigger
			class="trigger"
			accessibility-label={title}
			data-testid="trigger"
			bind:ref={triggerElement}
			{...trigger}
		>
			<Select.Value class="value" placeholder="Choose" data-testid="value" {...shown} />
			<Select.Icon class="icon" data-testid="icon" />
		</Select.Trigger>
	{/if}
	<Select.Portal data-testid="portal">
		{#if hasBackdrop}
			<Select.Backdrop class="backdrop" data-testid="backdrop" {...backdrop} />
		{/if}
		<Select.Positioner data-testid="positioner" align="start" {...positioner}>
			<Select.Popup class="popup" data-testid="popup" {...popup}>
				<Select.Arrow class="arrow" data-testid="arrow" />
				<Select.List class="list" data-testid="list" {...list}>
					{#if groups}
						{#each groups as group, index (group.name)}
							{#if index > 0}
								<Select.Separator class="separator" />
							{/if}
							<Select.Group data-testid={group.name}>
								<Select.GroupLabel class="group-label"><text>{group.name}</text></Select.GroupLabel>
								{#each group.options as option (option.value)}{@render row(option)}{/each}
							</Select.Group>
						{/each}
					{:else if isKeyedByPlace}
						{#each options as option, index (index)}{@render row(option)}{/each}
					{:else}
						{#each options as option (option.value)}{@render row(option)}{/each}
					{/if}
				</Select.List>
				{@render footer?.()}
			</Select.Popup>
		</Select.Positioner>
	</Select.Portal>
</Select.Root>

<style>
	:global {
		.label {
			margin-bottom: 8px;
		}
		.trigger {
			display: flex;
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			height: 48px;
			padding: 0 16px;
			border-radius: 12px;
			background-color: #f1f3f5;
		}
		.trigger.ui-popup-open {
			background-color: #e4e7eb;
		}
		.trigger.ui-disabled,
		.item.ui-disabled {
			opacity: 0.4;
		}
		.trigger.ui-invalid {
			background-color: #ffe3e3;
		}
		.value.ui-placeholder {
			color: #7b8794;
		}
		.icon {
			color: #7b8794;
		}
		.backdrop {
			background-color: rgba(0, 0, 0, 0.3);
			transition: opacity 150ms;
		}
		.popup {
			padding: 8px;
			border-radius: 16px;
			background-color: white;
			transition: opacity 150ms;
		}
		.popup.ui-starting-style,
		.popup.ui-ending-style,
		.backdrop.ui-starting-style,
		.backdrop.ui-ending-style {
			opacity: 0;
		}
		.arrow {
			width: 12px;
			height: 12px;
			background-color: white;
			transform: rotate(45deg);
		}
		.item {
			display: flex;
			flex-direction: row;
			align-items: center;
			height: 44px;
			padding: 0 12px;
			border-radius: 10px;
		}
		.item.ui-highlighted {
			background-color: #e6f0ff;
		}
		.check {
			width: 24px;
		}
		.item-text {
			color: #1f2933;
		}
		.remove {
			width: 44px;
			height: 44px;
		}
		.separator {
			height: 1px;
			margin: 8px 0;
			background-color: #e4e7eb;
		}
		.group-label {
			padding: 8px 12px;
		}
	}
</style>
