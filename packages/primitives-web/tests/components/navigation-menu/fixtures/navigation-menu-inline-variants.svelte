<!--
  Inline nested trees by `variant`: `deep` (three levels), `tab-boundary` and `tab-flow` (Tab
  order through nested menus) and `icons` (two items with Icons, the first open).
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let { variant }: { variant: "deep" | "tab-boundary" | "tab-flow" | "icons" } = $props();
</script>

<!-- The links carry tabindex 0: WebKit's Tab skips links without one. -->
{#snippet portal()}
	<NavigationMenu.Portal>
		<NavigationMenu.Positioner>
			<NavigationMenu.Popup>
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
{/snippet}

{#if variant === "deep"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="content-1">
					<NavigationMenu.Link tabindex={0} href="#link-1" data-testid="link-1">
						Link 1
					</NavigationMenu.Link>
					<NavigationMenu.Root defaultValue="level2-item-1">
						<NavigationMenu.List>
							<NavigationMenu.Item value="level2-item-1">
								<NavigationMenu.Trigger data-testid="level2-trigger-1">
									Level 2 Item 1
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="level2-content-1">
									<NavigationMenu.Link
										tabindex={0}
										href="#level2-link-1"
										data-testid="level2-link-1"
									>
										Level 2 Link 1
									</NavigationMenu.Link>
									<NavigationMenu.Root defaultValue="level3-item-1">
										<NavigationMenu.List>
											<NavigationMenu.Item value="level3-item-1">
												<NavigationMenu.Trigger data-testid="level3-trigger-1">
													Level 3 Item 1
												</NavigationMenu.Trigger>
												<NavigationMenu.Content data-testid="level3-content-1">
													<NavigationMenu.Link tabindex={0} href="#level3-link-1">
														Level 3 Link 1
													</NavigationMenu.Link>
												</NavigationMenu.Content>
											</NavigationMenu.Item>
											<NavigationMenu.Item value="level3-item-2">
												<NavigationMenu.Trigger data-testid="level3-trigger-2">
													Level 3 Item 2
												</NavigationMenu.Trigger>
												<NavigationMenu.Content data-testid="level3-content-2">
													<NavigationMenu.Link tabindex={0} href="#level3-link-2">
														Level 3 Link 2
													</NavigationMenu.Link>
												</NavigationMenu.Content>
											</NavigationMenu.Item>
										</NavigationMenu.List>
										<NavigationMenu.Viewport />
									</NavigationMenu.Root>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
							<NavigationMenu.Item value="level2-item-2">
								<NavigationMenu.Trigger data-testid="level2-trigger-2">
									Level 2 Item 2
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="level2-content-2">
									<NavigationMenu.Link tabindex={0} href="#level2-link-2">
										Level 2 Link 2
									</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
						</NavigationMenu.List>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render portal()}
	</NavigationMenu.Root>
{:else if variant === "tab-boundary"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Product</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-1">
					<NavigationMenu.Root defaultValue="nested-item-2">
						<NavigationMenu.List>
							<NavigationMenu.Item value="nested-item-1">
								<NavigationMenu.Trigger data-testid="nested-trigger-1">
									Engineering Leads
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="nested-popup-1">
									<NavigationMenu.Link tabindex={0} href="#releases">Releases</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
							<NavigationMenu.Item value="nested-item-2">
								<NavigationMenu.Trigger data-testid="nested-trigger-2">
									Startups
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="nested-popup-2">
									<NavigationMenu.Link tabindex={0} href="#quick-start">
										Quick start
									</NavigationMenu.Link>
									<NavigationMenu.Link tabindex={0} href="#menu">Menu</NavigationMenu.Link>
									<NavigationMenu.Link tabindex={0} href="#select" data-testid="nested-last-link">
										Select
									</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
						</NavigationMenu.List>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger data-testid="trigger-2">Learn</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-2">
					<NavigationMenu.Link tabindex={0} href="#learn">Learn link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render portal()}
	</NavigationMenu.Root>
{:else if variant === "tab-flow"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-product">Product</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-product">
					<NavigationMenu.Root defaultValue="developers" orientation="vertical">
						<NavigationMenu.List>
							<NavigationMenu.Item value="developers">
								<NavigationMenu.Trigger data-testid="nested-trigger-developers">
									Developers
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="nested-popup-developers">
									<NavigationMenu.Link
										tabindex={0}
										href="#get-started"
										data-testid="nested-link-get-started"
									>
										Get started
									</NavigationMenu.Link>
									<NavigationMenu.Link
										tabindex={0}
										href="#composition"
										data-testid="nested-link-composition"
									>
										Composition
									</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
							<NavigationMenu.Item value="design-systems">
								<NavigationMenu.Trigger data-testid="nested-trigger-design-systems">
									Design Systems
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="nested-popup-design-systems">
									<NavigationMenu.Link
										href="#styling"
										data-testid="nested-link-design-systems-styling"
									>
										Styling
									</NavigationMenu.Link>
									<NavigationMenu.Link tabindex={0} href="#accessibility">
										Accessibility
									</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
							<NavigationMenu.Item value="engineering-leads">
								<NavigationMenu.Trigger>Engineering Leads</NavigationMenu.Trigger>
								<NavigationMenu.Content>
									<NavigationMenu.Link tabindex={0} href="#releases">Releases</NavigationMenu.Link>
								</NavigationMenu.Content>
							</NavigationMenu.Item>
						</NavigationMenu.List>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger data-testid="trigger-learn">Learn</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link tabindex={0} href="#learn">Learn link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render portal()}
	</NavigationMenu.Root>
{:else}
	<NavigationMenu.Root defaultValue="item-1">
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger>
					Item 1<NavigationMenu.Icon data-testid="icon-1" />
				</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link tabindex={0} href="#link-1">Link 1</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger>
					Item 2<NavigationMenu.Icon data-testid="icon-2" />
				</NavigationMenu.Trigger>
				<NavigationMenu.Content>
					<NavigationMenu.Link tabindex={0} href="#link-2">Link 2</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render portal()}
	</NavigationMenu.Root>
{/if}
