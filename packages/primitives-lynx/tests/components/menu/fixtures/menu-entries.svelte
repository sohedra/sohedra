<script lang="ts" module>
	export interface AppCommand {
		readonly kind?: "command";
		readonly name: string;
		/** The item's `label` prop, where its name isn't what it shows. */
		readonly label?: string | null;
		readonly disabled?: boolean;
	}
	export interface AppSetting {
		readonly kind: "setting";
		readonly name: string;
		readonly disabled?: boolean;
	}
	export interface AppChoice {
		readonly kind: "choice";
		readonly name: string;
		readonly options: readonly string[];
		readonly value?: string;
		readonly disabled?: boolean;
	}
	export interface AppSection {
		readonly kind: "section";
		readonly name: string;
		readonly entries: readonly AppEntry[];
	}
	export interface AppSubmenu {
		readonly kind: "submenu";
		readonly name: string;
		readonly entries: readonly AppEntry[];
		readonly disabled?: boolean;
		readonly root?: MenuSubmenuRootProps;
		readonly positioner?: MenuPositionerProps;
		readonly popup?: MenuPopupProps;
		readonly keepMounted?: boolean;
		/** Whether it has a search field, and what its provider is given. */
		readonly provider?: MenuFilterProviderProps;
	}
	export type AppEntry = AppCommand | AppSetting | AppChoice | AppSection | AppSubmenu;

	/** What the app gives each part of a kind. */
	export interface AppParts {
		readonly item?: MenuItemProps;
		readonly setting?: MenuCheckboxItemProps;
		readonly option?: Omit<MenuRadioItemProps, "value">;
		readonly check?: MenuCheckboxItemIndicatorProps;
		readonly choice?: MenuRadioGroupProps<string>;
		readonly submenuTrigger?: MenuSubmenuTriggerProps;
		readonly onItemTap?: (
			name: string,
			event: Parameters<NonNullable<MenuItemProps["ontap"]>>[0],
		) => void;
		/** Each item has a button of its own, given these props. */
		readonly pin?: (name: string) => ButtonProps;
	}
</script>

<script lang="ts">
	import {
		Button,
		type ButtonProps,
		Menu,
		type MenuCheckboxItemIndicatorProps,
		type MenuCheckboxItemProps,
		type MenuFilterProviderProps,
		type MenuItemProps,
		type MenuPopupProps,
		type MenuPositionerProps,
		type MenuRadioGroupProps,
		type MenuRadioItemProps,
		type MenuSubmenuRootProps,
		type MenuSubmenuTriggerProps,
	} from "../../../../src/index.js";

	let {
		entries,
		parts = {},
		log = [],
	}: { entries: readonly AppEntry[]; parts?: AppParts; log?: string[] } = $props();

	const { onItemTap, pin } = $derived(parts);
</script>

{#snippet submenu(entry: AppSubmenu)}
	<Menu.SubmenuRoot
		{...entry.root}
		onOpenChange={(open, details) => {
			log.push(`${entry.name} ${open ? "open" : "close"} ${details.reason}`);
			entry.root?.onOpenChange?.(open, details);
		}}
	>
		<Menu.SubmenuTrigger
			class="item"
			label={entry.name}
			disabled={entry.disabled}
			data-testid={entry.name}
			{...parts.submenuTrigger}
		>
			<text>{entry.name}</text>
			<text class="hint">›</text>
		</Menu.SubmenuTrigger>
		<Menu.Portal keepMounted={entry.keepMounted}>
			<Menu.Positioner data-testid={`${entry.name} positioner`} {...entry.positioner}>
				<Menu.Popup class="popup" data-testid={`${entry.name} popup`} {...entry.popup}>
					{#if entry.provider}
						<Menu.Input class="input" data-testid={`${entry.name} input`} />
					{/if}
					{@render rows(entry.entries)}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
{/snippet}

{#snippet rows(entries: readonly AppEntry[])}
	{#each entries as entry (entry.name)}
		{#if entry.kind === "setting"}
			<Menu.CheckboxItem
				class="item"
				label={entry.name}
				disabled={entry.disabled}
				data-testid={entry.name}
				{...parts.setting}
				onCheckedChange={(checked, details) => {
					log.push(`${entry.name} ${checked} ${details.reason}`);
					parts.setting?.onCheckedChange?.(checked, details);
				}}
			>
				<Menu.CheckboxItemIndicator
					class="check"
					data-testid={`${entry.name} check`}
					{...parts.check}
				>
					<text>✓</text>
				</Menu.CheckboxItemIndicator>
				<text>{entry.name}</text>
			</Menu.CheckboxItem>
		{:else if entry.kind === "choice"}
			<Menu.RadioGroup
				defaultValue={entry.value}
				disabled={entry.disabled}
				data-testid={entry.name}
				{...parts.choice}
				onValueChange={(value, details) => {
					log.push(`${entry.name} ${value} ${details.reason}`);
					parts.choice?.onValueChange?.(value, details);
				}}
			>
				<Menu.GroupLabel class="group-label"><text>{entry.name}</text></Menu.GroupLabel>
				{#each entry.options as option (option)}
					<Menu.RadioItem
						class="item"
						value={option}
						label={option}
						data-testid={option}
						{...parts.option}
					>
						<Menu.RadioItemIndicator class="check" data-testid={`${option} check`} {...parts.check}>
							<text>•</text>
						</Menu.RadioItemIndicator>
						<text>{option}</text>
					</Menu.RadioItem>
				{/each}
			</Menu.RadioGroup>
		{:else if entry.kind === "section"}
			<Menu.Group data-testid={entry.name}>
				<Menu.GroupLabel class="group-label"><text>{entry.name}</text></Menu.GroupLabel>
				{@render rows(entry.entries)}
			</Menu.Group>
			<Menu.Separator class="separator" data-testid={`${entry.name} line`} />
		{:else if entry.kind === "submenu"}
			{#if entry.provider}
				<Menu.FilterProvider {...entry.provider}>{@render submenu(entry)}</Menu.FilterProvider>
			{:else}
				{@render submenu(entry)}
			{/if}
		{:else}
			<Menu.Item
				class="item"
				label={entry.label === null ? undefined : (entry.label ?? entry.name)}
				disabled={entry.disabled}
				data-testid={entry.name}
				ontap={(event) => {
					log.push(entry.name);
					onItemTap?.(entry.name, event);
				}}
				{...parts.item}
			>
				<text>{entry.name}</text>
				{#if pin}
					<Button class="pin" data-testid={`pin ${entry.name}`} {...pin(entry.name)}>
						<text>Pin</text>
					</Button>
				{/if}
			</Menu.Item>
		{/if}
	{/each}
{/snippet}

{@render rows(entries)}
