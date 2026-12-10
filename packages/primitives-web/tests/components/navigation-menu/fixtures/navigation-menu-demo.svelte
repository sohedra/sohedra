<!--
  Two items with two links each in a portalled popup. Props add a top-level link item, a
  disabled trigger, `first`/`last` buttons around the menu, an Arrow or a kept-mounted Portal;
  `close()` and `unmount()` are the Root's actions.
-->
<script lang="ts">
	import {
		NavigationMenu,
		type NavigationMenuRootProps,
	} from "#lib/components/navigation-menu/index.js";

	let {
		value = $bindable(),
		keepMountedPortal = false,
		topLevelLink = false,
		disabledTrigger = false,
		outsideButtons = false,
		arrow = false,
		row = false,
		...rootProps
	}: NavigationMenuRootProps & {
		keepMountedPortal?: boolean;
		topLevelLink?: boolean;
		disabledTrigger?: boolean;
		outsideButtons?: boolean;
		arrow?: boolean;
		/** Lays the triggers out in a row, so the open popup doesn't cover the next one. */
		row?: boolean;
	} = $props();

	let root: ReturnType<typeof NavigationMenu.Root> | undefined = $state();

	export function close() {
		root?.close();
	}

	export function unmount() {
		root?.unmount();
	}
</script>

<!-- Links and the outside buttons carry tabindex 0: WebKit's Tab skips them without one. -->
{#if outsideButtons}<button data-testid="first" tabindex="0">first</button>{/if}
<NavigationMenu.Root bind:this={root} bind:value {...rootProps}>
	<NavigationMenu.List style={row ? "display: flex" : undefined}>
		<NavigationMenu.Item value="item-1">
			<NavigationMenu.Trigger data-testid="trigger-1" disabled={disabledTrigger}
				>Item 1</NavigationMenu.Trigger
			>
			<NavigationMenu.Content data-testid="popup-1">
				<NavigationMenu.Link tabindex={0} href="#link-1">Link 1</NavigationMenu.Link>
				{#if !topLevelLink && !disabledTrigger}
					<NavigationMenu.Link tabindex={0} href="#link-2">Link 2</NavigationMenu.Link>
				{/if}
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		{#if !disabledTrigger}
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger data-testid="trigger-2">Item 2</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-2">
					{#if topLevelLink}
						<NavigationMenu.Link tabindex={0} href="#link-2">Link 2</NavigationMenu.Link>
					{:else}
						<NavigationMenu.Link tabindex={0} href="#link-3">Link 3</NavigationMenu.Link>
						<NavigationMenu.Link tabindex={0} href="#link-4">Link 4</NavigationMenu.Link>
					{/if}
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		{/if}
		{#if topLevelLink}
			<NavigationMenu.Item>
				<NavigationMenu.Link tabindex={0} href="#top-level-link" data-testid="top-level-link"
					>Top level link</NavigationMenu.Link
				>
			</NavigationMenu.Item>
		{/if}
	</NavigationMenu.List>

	<NavigationMenu.Portal keepMounted={keepMountedPortal}>
		<NavigationMenu.Positioner data-testid="top-level-positioner">
			<NavigationMenu.Popup data-testid="popup-root">
				{#if arrow}<NavigationMenu.Arrow data-testid="arrow" />{/if}
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
</NavigationMenu.Root>
{#if outsideButtons}<button data-testid="last" tabindex="0">last</button>{/if}
