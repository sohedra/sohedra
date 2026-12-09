<!-- The MenuRoot.test.tsx fixtures in one component: `variant` picks ContainedTriggerMenu or DetachedTriggerMenu (both TestMenuContents), or `"contents"` TestMenuContents alone, without a trigger. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPopupProps,
		MenuPortalProps,
		MenuRootActions,
		MenuRootProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
		MenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	type Content =
		| "default"
		| "keep-mounted-submenu"
		| "numbers"
		| "submenu"
		| "item-kinds"
		| "alpha-beta"
		| "item";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		portalProps = {},
		popupProps = {},
		triggerProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
		content = "default",
		onItemClick,
		wrap,
	}: {
		variant?: "contained" | "detached" | "contents";
		open?: boolean;
		rootProps?: Partial<MenuRootProps>;
		portalProps?: Partial<MenuPortalProps>;
		popupProps?: Partial<MenuPopupProps>;
		triggerProps?: Partial<MenuTriggerProps>;
		submenuProps?: Partial<MenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps>;
		content?: Content;
		onItemClick?: () => void;
		wrap?: "outside" | "inputs";
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "detached" ? Menu.createHandle() : undefined;

	let root = $state<MenuRootActions>();

	export function close() {
		root?.close();
	}

	export function unmount() {
		root?.unmount();
	}
</script>

{#snippet defaultItems()}
	<Menu.Item data-testid="item-1">Item 1</Menu.Item>
	<Menu.Item data-testid="item-2">Item 2</Menu.Item>
	<Menu.Item data-testid="item-3" disabled>Item 3</Menu.Item>
	<Menu.SubmenuRoot {...submenuProps}>
		<Menu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}
			>Item 4</Menu.SubmenuTrigger
		>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid="submenu">
					<Menu.Item data-testid="item-4_1">Item 4.1</Menu.Item>
					<Menu.Item data-testid="item-4_2">Item 4.2</Menu.Item>
					<Menu.SubmenuRoot {...submenuProps}>
						<Menu.SubmenuTrigger data-testid="nested-submenu-trigger" {...submenuTriggerProps}
							>Item 4.3</Menu.SubmenuTrigger
						>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup data-testid="nested-submenu">
									<Menu.Item data-testid="item-4_3_1">Item 4.3.1</Menu.Item>
									<Menu.Item data-testid="item-4_3_2">Item 4.3.2</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
	<Menu.Item data-testid="item-5">Item 5</Menu.Item>
{/snippet}

{#snippet keepMountedSubmenu()}
	<Menu.Item data-testid="item-1">Item 1</Menu.Item>
	<Menu.SubmenuRoot>
		<Menu.SubmenuTrigger data-testid="submenu-trigger" delay={0}>Item 2</Menu.SubmenuTrigger>
		<Menu.Portal keepMounted>
			<Menu.Positioner data-testid="submenu-positioner">
				<Menu.Popup data-testid="submenu">
					<Menu.Item>Item 2.1</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.SubmenuRoot>
	<Menu.Item data-testid="item-3">Item 3</Menu.Item>
{/snippet}

{#snippet popupContent()}
	{#if content === "default"}
		{@render defaultItems()}
	{:else if content === "keep-mounted-submenu"}
		{@render keepMountedSubmenu()}
	{:else if content === "numbers"}
		<Menu.Item data-testid="item-1">1</Menu.Item>
		<Menu.Item data-testid="item-2" onclick={onItemClick}>2</Menu.Item>
		<Menu.Item data-testid="item-3">3</Menu.Item>
	{:else if content === "submenu"}
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}
				>Submenu</Menu.SubmenuTrigger
			>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="submenu-popup">
						<Menu.Item>Nested item</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{:else if content === "item-kinds"}
		<Menu.Item data-testid="item">Item</Menu.Item>
		<Menu.CheckboxItem data-testid="checkbox-item">Checkbox item</Menu.CheckboxItem>
		<Menu.RadioGroup>
			<Menu.RadioItem data-testid="radio-item" value="radio">Radio item</Menu.RadioItem>
		</Menu.RadioGroup>
	{:else if content === "alpha-beta"}
		<Menu.Item data-testid="alpha">Alpha</Menu.Item>
		<Menu.Item data-testid="beta">Beta</Menu.Item>
	{:else if content === "item"}
		<Menu.Item data-testid="item" onclick={onItemClick}>Item</Menu.Item>
	{/if}
{/snippet}

{#snippet portal()}
	<Menu.Portal {...portalProps}>
		<Menu.Positioner data-testid="menu-positioner">
			<Menu.Popup data-testid="menu" {...popupProps}>
				{@render popupContent()}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#if wrap === "inputs"}<input />{/if}
{#if variant === "contained"}
	<Menu.Root bind:this={root} bind:open {...rootProps}>
		<Menu.Trigger {...triggerProps}>Toggle</Menu.Trigger>
		{@render portal()}
	</Menu.Root>
{:else if variant === "contents"}
	<Menu.Root bind:this={root} bind:open {...rootProps}>
		{@render portal()}
	</Menu.Root>
{:else}
	<Menu.Root bind:this={root} bind:open {handle} {...rootProps}>
		{@render portal()}
	</Menu.Root>
	<Menu.Trigger {handle} {...triggerProps}>Toggle</Menu.Trigger>
{/if}
{#if wrap === "outside"}<div data-testid="outside">Outside</div>{/if}
{#if wrap === "inputs"}<input data-testid="after" />{/if}
