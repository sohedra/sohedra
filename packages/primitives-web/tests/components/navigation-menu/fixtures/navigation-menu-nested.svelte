<!--
  `TestNestedNavigationMenu`: the first item's content holds a nested menu with its own
  portalled popup on the right (`nested-root`). With `closeOnClick`, the links close on click and the nested link
  has a test id (`TestNestedNavigationMenuWithCloseOnClick`, which has no second item).
-->
<script lang="ts">
	import {
		NavigationMenu,
		type NavigationMenuRootProps,
	} from "#lib/components/navigation-menu/index.js";

	let { closeOnClick = false, ...rootProps }: NavigationMenuRootProps & { closeOnClick?: boolean } =
		$props();
</script>

<NavigationMenu.Root {...rootProps}>
	<NavigationMenu.List>
		<NavigationMenu.Item value="item-1">
			<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
			<NavigationMenu.Content data-testid="popup-1">
				<NavigationMenu.Link href="#link-1" {closeOnClick}>Link 1</NavigationMenu.Link>
				<NavigationMenu.Root data-testid="nested-root">
					<NavigationMenu.List>
						<NavigationMenu.Item value="nested-item-1">
							<NavigationMenu.Trigger data-testid="nested-trigger-1">
								Nested Item 1
							</NavigationMenu.Trigger>
							<NavigationMenu.Content data-testid="nested-popup-1">
								<NavigationMenu.Link
									href="#nested-link-1"
									{closeOnClick}
									data-testid={closeOnClick ? "nested-link-1" : undefined}
								>
									Nested Link 1
								</NavigationMenu.Link>
							</NavigationMenu.Content>
						</NavigationMenu.Item>
					</NavigationMenu.List>
					<NavigationMenu.Portal>
						<NavigationMenu.Positioner
							side="right"
							data-testid={closeOnClick ? undefined : "nested-positioner"}
						>
							<NavigationMenu.Popup>
								<NavigationMenu.Viewport />
							</NavigationMenu.Popup>
						</NavigationMenu.Positioner>
					</NavigationMenu.Portal>
				</NavigationMenu.Root>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		{#if !closeOnClick}
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger data-testid="trigger-2">Item 2</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-2">
					<NavigationMenu.Link href="#link-3">Link 3</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		{/if}
	</NavigationMenu.List>

	<NavigationMenu.Portal>
		<NavigationMenu.Positioner data-testid={closeOnClick ? undefined : "top-level-positioner"}>
			<NavigationMenu.Popup>
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
</NavigationMenu.Root>
