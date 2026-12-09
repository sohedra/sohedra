<!--
  The MenuRoot.test.tsx JSX around TestMenu (fixtures/root-a-test-menu.svelte): the
  `popupProps.children` of each case (`content`), a trigger `render` element with a custom id
  (`customTriggerId`) and an "Outside" button after the menu (`outsideButton`).
-->
<script lang="ts">
	import type { ComponentProps } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuItemState, MenuTriggerState } from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	import TestMenu from "./menu-root-a-test-menu.svelte";

	type TestMenuProps = ComponentProps<typeof TestMenu>;

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
		direction,
		content = "default",
		customTriggerId,
		outsideButton = false,
		onItemClick,
	}: {
		variant?: TestMenuProps["variant"];
		open?: boolean;
		rootProps?: TestMenuProps["rootProps"];
		submenuProps?: TestMenuProps["submenuProps"];
		submenuTriggerProps?: TestMenuProps["submenuTriggerProps"];
		direction?: TestMenuProps["direction"];
		content?:
			| "default"
			| "groups"
			| "hidden-first"
			| "letters"
			| "labelled"
			| "hidden-apple"
			| "native-disabled"
			| "non-stringifiable"
			| "diacritic"
			| "diacritic-start"
			| "click-items"
			| "playlist-submenu"
			| "numbered"
			| "numbered-submenu";
		customTriggerId?: string;
		outsideButton?: boolean;
		onItemClick?: () => void;
	} = $props();
</script>

{#snippet customTrigger({ props, children }: RenderSnippetProps<MenuTriggerState>)}
	<button {...props} id={customTriggerId}>{@render children?.()}</button>
{/snippet}

{#snippet disabledButton({ props, children }: RenderSnippetProps<MenuItemState>)}
	<button {...props} type="button" disabled>{@render children?.()}</button>
{/snippet}

{#snippet popupChildren()}
	{#if content === "groups"}
		<Menu.Group>
			<Menu.Item>Apple</Menu.Item>
			<Menu.Item>Banana</Menu.Item>
		</Menu.Group>
		<Menu.Group>
			<Menu.Item>Cherry</Menu.Item>
		</Menu.Group>
	{:else if content === "hidden-first"}
		<Menu.Item data-testid="item-1" style="display: none">Item 1</Menu.Item>
		<Menu.Item data-testid="item-2">Item 2</Menu.Item>
		<Menu.Item data-testid="item-3">Item 3</Menu.Item>
	{:else if content === "letters"}
		<Menu.Item>Aa</Menu.Item>
		<Menu.Item>Ba</Menu.Item>
		<Menu.Item>Bb</Menu.Item>
		<Menu.Item>Ca</Menu.Item>
		<Menu.Item>Cb</Menu.Item>
		<Menu.Item>Cd</Menu.Item>
	{:else if content === "labelled"}
		<Menu.Item label="Aa">1</Menu.Item>
		<Menu.Item label="Ba">2</Menu.Item>
		<Menu.Item label="Bb">3</Menu.Item>
		<Menu.Item label="Ca">4</Menu.Item>
	{:else if content === "hidden-apple"}
		<Menu.Item data-testid="item-hidden" style="display: none">Apple</Menu.Item>
		<Menu.Item data-testid="item-apricot">Apricot</Menu.Item>
		<Menu.Item data-testid="item-banana">Banana</Menu.Item>
	{:else if content === "native-disabled"}
		<Menu.Item>Apple</Menu.Item>
		<Menu.Item data-testid="item-banana" nativeButton render={disabledButton}>Banana</Menu.Item>
		<Menu.Item data-testid="item-blueberry">Blueberry</Menu.Item>
	{:else if content === "non-stringifiable"}
		<Menu.Item>Aa</Menu.Item>
		<Menu.Item>Ba</Menu.Item>
		<Menu.Item />
		<Menu.Item><div>Nested Content</div></Menu.Item>
		<Menu.Item>{undefined}</Menu.Item>
		<Menu.Item>{null}</Menu.Item>
		<Menu.Item>Bc</Menu.Item>
	{:else if content === "diacritic"}
		<Menu.Item>Aa</Menu.Item>
		<Menu.Item>Ba</Menu.Item>
		<Menu.Item>Bb</Menu.Item>
		<Menu.Item>Bą</Menu.Item>
	{:else if content === "diacritic-start"}
		<Menu.Item>Aa</Menu.Item>
		<Menu.Item>ąa</Menu.Item>
		<Menu.Item>ąb</Menu.Item>
		<Menu.Item>ąc</Menu.Item>
	{:else if content === "click-items"}
		<Menu.Item onclick={() => onItemClick?.()}>Item One</Menu.Item>
		<Menu.Item onclick={() => onItemClick?.()}>Item Two</Menu.Item>
		<Menu.Item onclick={() => onItemClick?.()}>Item Three</Menu.Item>
	{:else if content === "playlist-submenu"}
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger data-testid="submenu-trigger">Add to Playlist</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="submenu">
						<Menu.Item>Add now</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{:else if content === "numbered"}
		<Menu.Item>Item 1</Menu.Item>
		<Menu.Item data-testid="item-2">Item 2</Menu.Item>
		<Menu.Item>Item 3</Menu.Item>
	{:else if content === "numbered-submenu"}
		<Menu.Item>Item 1</Menu.Item>
		<Menu.SubmenuRoot>
			<Menu.SubmenuTrigger data-testid="submenu-trigger">Item 2</Menu.SubmenuTrigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup data-testid="submenu">
						<Menu.Item>Nested 2.1</Menu.Item>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
		<Menu.Item>Item 3</Menu.Item>
	{/if}
{/snippet}

<div>
	<TestMenu
		{variant}
		bind:open
		{rootProps}
		{submenuProps}
		{submenuTriggerProps}
		{direction}
		popupChildren={content === "default" ? undefined : popupChildren}
		triggerRender={customTriggerId ? customTrigger : undefined}
	/>
	{#if outsideButton}<button data-testid="outside">Outside</button>{/if}
</div>
