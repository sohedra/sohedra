<!--
  `TestInlineNestedNavigationMenu`: the first item's content holds a nested menu
  without a Positioner, whose contents show in an inline Viewport inside the parent popup.
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		nestedDefaultValue = "nested-item-1",
		nestedItem1Value = "nested-item-1",
		keepMountedContent = false,
		nestedLinkCloseOnClick = false,
		outsideButton = false,
	}: {
		nestedDefaultValue?: string | number | boolean | null;
		nestedItem1Value?: string | number | boolean;
		keepMountedContent?: boolean;
		nestedLinkCloseOnClick?: boolean;
		outsideButton?: boolean;
	} = $props();
</script>

<NavigationMenu.Root>
	<NavigationMenu.List>
		<NavigationMenu.Item value="item-1">
			<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
			<NavigationMenu.Content data-testid="popup-1" keepMounted={keepMountedContent}>
				<NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
				<NavigationMenu.Root defaultValue={nestedDefaultValue ?? undefined}>
					<NavigationMenu.List data-testid="inline-nested-list">
						<NavigationMenu.Item value={nestedItem1Value}>
							<NavigationMenu.Trigger data-testid="nested-trigger-1"
								>Nested Item 1</NavigationMenu.Trigger
							>
							<NavigationMenu.Content data-testid="nested-popup-1" keepMounted={keepMountedContent}>
								<NavigationMenu.Link href="#nested-link-1" closeOnClick={nestedLinkCloseOnClick}
									>Nested Link 1</NavigationMenu.Link
								>
							</NavigationMenu.Content>
						</NavigationMenu.Item>
						<NavigationMenu.Item value="nested-item-2">
							<NavigationMenu.Trigger data-testid="nested-trigger-2"
								>Nested Item 2</NavigationMenu.Trigger
							>
							<NavigationMenu.Content data-testid="nested-popup-2" keepMounted={keepMountedContent}>
								<NavigationMenu.Link href="#nested-link-2">Nested Link 2</NavigationMenu.Link>
							</NavigationMenu.Content>
						</NavigationMenu.Item>
					</NavigationMenu.List>
					<NavigationMenu.Viewport data-testid="inline-nested-viewport" />
				</NavigationMenu.Root>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		<NavigationMenu.Item value="item-2">
			<NavigationMenu.Trigger data-testid="trigger-2">Item 2</NavigationMenu.Trigger>
			<NavigationMenu.Content data-testid="popup-2" keepMounted={keepMountedContent}>
				<NavigationMenu.Link href="#link-3">Link 3</NavigationMenu.Link>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
	</NavigationMenu.List>

	<NavigationMenu.Portal>
		<NavigationMenu.Positioner data-testid="positioner">
			<NavigationMenu.Popup data-testid="popup-root">
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
</NavigationMenu.Root>
<!-- Fixed in a corner: the open popup covers the place after the menu, and a real click hits what is on top. -->
{#if outsideButton}<button data-testid="outside" style="position: fixed; right: 0; bottom: 0"
		>outside</button
	>{/if}
