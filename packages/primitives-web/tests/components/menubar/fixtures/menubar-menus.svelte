<!--
  The small menubar trees of the Menubar tests, from specs: each menu has a trigger, a
  positioner and a popup with items, and may be filterable, disabled, open, controlled or hold a
  submenu. `direction` wraps the menubar in a DirectionProvider.
-->
<script lang="ts" module>
	export interface ItemSpec {
		label: string;
		testId?: string;
		onclick?: () => void;
	}

	export interface MenuSpec {
		label: string;
		triggerTestId?: string;
		menuTestId?: string;
		positionerStyle?: string;
		/** Keeps the menu's Portal mounted while closed. */
		keepMounted?: boolean;
		triggerDisabled?: boolean;
		/** Opens the menu from the start (`open`, uncontrolled after that). */
		open?: boolean;
		/** The app holds the menu's `open` and sets it from `onOpenChange`. */
		controlled?: boolean;
		/** Wraps the menu in Menu.FilterProvider with an input and a list. */
		filter?: { inputLabel: string };
		onOpenChange?: (open: boolean, details: MenuRootChangeEventDetails) => void;
		items: ItemSpec[];
		submenu?: {
			label: string;
			triggerTestId?: string;
			menuTestId?: string;
			onOpenChange?: (open: boolean) => void;
			items: ItemSpec[];
		};
	}
</script>

<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootChangeEventDetails } from "#lib/components/menu/menu-types.js";
	import { Menubar, type MenubarProps } from "#lib/components/menubar/index.js";

	let {
		menubar = {},
		menus,
		direction,
	}: { menubar?: MenubarProps; menus: MenuSpec[]; direction?: "ltr" | "rtl" } = $props();

	// The controlled menus' `open`, by index.
	let opens: Record<number, boolean> = $state({});
</script>

{#snippet items(list: ItemSpec[])}
	{#each list as item, index (index)}
		<Menu.Item data-testid={item.testId} onclick={item.onclick}>{item.label}</Menu.Item>
	{/each}
{/snippet}

{#snippet popupContent(spec: MenuSpec)}
	{#if spec.filter}
		<Menu.Input aria-label={spec.filter.inputLabel} />
		<Menu.List>{@render items(spec.items)}</Menu.List>
	{:else}
		{@render items(spec.items)}
	{/if}
	{#if spec.submenu}
		<Menu.SubmenuRoot onOpenChange={spec.submenu.onOpenChange}>
			<Menu.SubmenuTrigger data-testid={spec.submenu.triggerTestId}
				>{spec.submenu.label}</Menu.SubmenuTrigger
			>
			<Menu.Portal>
				<Menu.Positioner data-testid={spec.submenu.menuTestId}>
					<Menu.Popup>{@render items(spec.submenu.items)}</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.SubmenuRoot>
	{/if}
{/snippet}

{#snippet menu(spec: MenuSpec, index: number)}
	<Menu.Root
		open={spec.controlled ? (opens[index] ?? false) : undefined}
		defaultOpen={spec.open}
		onOpenChange={(next, details) => {
			spec.onOpenChange?.(next, details);
			if (spec.controlled) {
				opens[index] = next;
			}
		}}
	>
		<Menu.Trigger data-testid={spec.triggerTestId} disabled={spec.triggerDisabled}
			>{spec.label}</Menu.Trigger
		>
		<Menu.Portal keepMounted={spec.keepMounted}>
			<Menu.Positioner data-testid={spec.menuTestId} style={spec.positionerStyle}>
				<Menu.Popup>{@render popupContent(spec)}</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#snippet bar()}
	<Menubar {...menubar}>
		{#each menus as spec, index (index)}
			{#if spec.filter}
				<Menu.FilterProvider>{@render menu(spec, index)}</Menu.FilterProvider>
			{:else}
				{@render menu(spec, index)}
			{/if}
		{/each}
	</Menubar>
{/snippet}

{#if direction}
	<DirectionProvider {direction}>{@render bar()}</DirectionProvider>
{:else}
	{@render bar()}
{/if}
