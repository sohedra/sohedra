<!--
  One-off Root trees by `variant`: `side`, `action`, `no-viewport`, `dialog`, `popover` and `deep`
  (three inline levels, the innermost link closing on click).
-->
<script lang="ts">
	import { Dialog } from "#lib/components/dialog/index.js";
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";
	import { Popover } from "#lib/components/popover/index.js";

	let {
		variant,
		side = "bottom",
		direction = "ltr",
	}: {
		variant: "side" | "action" | "no-viewport" | "dialog" | "popover" | "deep";
		side?: "left" | "inline-start" | "inline-end" | "bottom";
		direction?: "ltr" | "rtl";
	} = $props();

	const stop = (event: Event) => event.stopPropagation();
</script>

{#snippet portal(testId?: string)}
	<NavigationMenu.Portal>
		<NavigationMenu.Positioner>
			<NavigationMenu.Popup data-testid={testId}>
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
{/snippet}

{#if variant === "side"}
	<DirectionProvider {direction}>
		<NavigationMenu.Root>
			<NavigationMenu.List>
				<NavigationMenu.Item value="item-1">
					<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			</NavigationMenu.List>
			<NavigationMenu.Portal>
				<NavigationMenu.Positioner {side}>
					<NavigationMenu.Popup data-testid="popup-root">
						<NavigationMenu.Viewport />
					</NavigationMenu.Popup>
				</NavigationMenu.Positioner>
			</NavigationMenu.Portal>
		</NavigationMenu.Root>
	</DirectionProvider>
{:else if variant === "action"}
	<div>
		<NavigationMenu.Root>
			<NavigationMenu.List>
				<NavigationMenu.Item value="item">
					<NavigationMenu.Trigger>Trigger</NavigationMenu.Trigger>
					<NavigationMenu.Content>
						<button>Action</button>
					</NavigationMenu.Content>
				</NavigationMenu.Item>
			</NavigationMenu.List>
			{@render portal("popup")}
		</NavigationMenu.Root>
		<button>After menu</button>
	</div>
{:else if variant === "no-viewport"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item">
				<NavigationMenu.Trigger>Trigger</NavigationMenu.Trigger>
				<NavigationMenu.Content>Content</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		<NavigationMenu.Portal>
			<NavigationMenu.Positioner>
				<NavigationMenu.Popup>Popup</NavigationMenu.Popup>
			</NavigationMenu.Positioner>
		</NavigationMenu.Portal>
	</NavigationMenu.Root>
{:else if variant === "dialog" || variant === "popover"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-1">
					{#if variant === "dialog"}
						<Dialog.Root>
							<Dialog.Trigger data-testid="dialog-trigger">Open dialog</Dialog.Trigger>
							<Dialog.Portal>
								<!-- Positioned, so it paints over the internal backdrop a real click would hit. -->
								<Dialog.Popup data-testid="dialog-popup" onclick={stop} style="position: relative">
									<button type="button" data-testid="dialog-button">Dialog button</button>
								</Dialog.Popup>
							</Dialog.Portal>
						</Dialog.Root>
					{:else}
						<Popover.Root>
							<Popover.Trigger data-testid="popover-trigger">Open popover</Popover.Trigger>
							<Popover.Portal>
								<Popover.Positioner>
									<Popover.Popup data-testid="popover-popup" onclick={stop}>
										<button type="button" data-testid="popover-button">Popover button</button>
									</Popover.Popup>
								</Popover.Positioner>
							</Popover.Portal>
						</Popover.Root>
					{/if}
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		{@render portal()}
	</NavigationMenu.Root>
{:else}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="content-1">
					<NavigationMenu.Root defaultValue="level2-item-1">
						<NavigationMenu.List>
							<NavigationMenu.Item value="level2-item-1">
								<NavigationMenu.Trigger data-testid="level2-trigger-1">
									Level 2 Item 1
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="level2-content-1">
									<NavigationMenu.Root defaultValue="level3-item-1">
										<NavigationMenu.List>
											<NavigationMenu.Item value="level3-item-1">
												<NavigationMenu.Trigger data-testid="level3-trigger-1">
													Level 3 Item 1
												</NavigationMenu.Trigger>
												<NavigationMenu.Content data-testid="level3-content-1">
													<NavigationMenu.Link
														href="#level3-link-1"
														closeOnClick
														data-testid="level3-link-1"
													>
														Level 3 Link 1
													</NavigationMenu.Link>
												</NavigationMenu.Content>
											</NavigationMenu.Item>
										</NavigationMenu.List>
										<NavigationMenu.Viewport />
									</NavigationMenu.Root>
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
{/if}
