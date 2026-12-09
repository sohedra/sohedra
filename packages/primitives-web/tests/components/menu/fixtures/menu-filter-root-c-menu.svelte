<!-- The single filterable menu most of MenuFilterRoot.test.tsx renders inline (from `describe('keyboard navigation')` on): a trigger, an input, optional Clear, Empty, auxiliary button, Viewport… -->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuFilterProviderProps,
		MenuInputProps,
		MenuItemProps,
		MenuListProps,
		MenuPopupProps,
		MenuRootProps,
		MenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	type Item = string | { text: string; props?: Partial<MenuItemProps> };

	let {
		providerProps = {},
		rootProps = {},
		trigger = true,
		triggerProps = {},
		keepMounted = false,
		popupProps = {},
		inputProps = { "aria-label": "Filter actions" },
		inputLabel,
		clear = false,
		empty,
		auxiliary = false,
		viewport = false,
		groupLabel,
		listProps = {},
		items = ["Rename", "Duplicate", "Delete"],
		direction,
	}: {
		providerProps?: Partial<MenuFilterProviderProps>;
		rootProps?: Partial<MenuRootProps>;
		trigger?: boolean;
		triggerProps?: Partial<MenuTriggerProps>;
		keepMounted?: boolean;
		popupProps?: Partial<MenuPopupProps>;
		inputProps?: Partial<MenuInputProps>;
		/** Renders `<label for={inputProps.id}>` with this text. */
		inputLabel?: string;
		clear?: boolean;
		empty?: string;
		auxiliary?: boolean;
		viewport?: boolean;
		/** Renders a group with only a label, before the items. */
		groupLabel?: string;
		listProps?: Partial<MenuListProps>;
		items?: Item[];
		direction?: "ltr" | "rtl";
	} = $props();

	const normalized = $derived(
		items.map((item) => (typeof item === "string" ? { text: item, props: {} } : item)),
	);
</script>

{#snippet list()}
	<Menu.List {...listProps}>
		{#if groupLabel}
			<Menu.Group>
				<Menu.GroupLabel>{groupLabel}</Menu.GroupLabel>
			</Menu.Group>
		{/if}
		{#each normalized as item (item.text)}
			<Menu.Item {...item.props}>{item.text}</Menu.Item>
		{/each}
	</Menu.List>
{/snippet}

<DirectionProvider {direction}>
	<Menu.FilterProvider {...providerProps}>
		<Menu.Root {...rootProps}>
			{#if trigger}
				<Menu.Trigger {...triggerProps}>Actions</Menu.Trigger>
			{/if}
			<Menu.Portal {keepMounted}>
				<Menu.Positioner>
					<Menu.Popup {...popupProps}>
						{#if inputLabel}
							<label for={inputProps.id}>{inputLabel}</label>
						{/if}
						<Menu.Input {...inputProps} />
						{#if clear}
							<Menu.Clear aria-label="Clear filter" />
						{/if}
						{#if empty}
							<Menu.Empty>{empty}</Menu.Empty>
						{/if}
						{#if auxiliary}
							<button type="button">Auxiliary action</button>
						{/if}
						{#if viewport}
							<Menu.Viewport>{@render list()}</Menu.Viewport>
						{:else}
							{@render list()}
						{/if}
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
</DirectionProvider>
