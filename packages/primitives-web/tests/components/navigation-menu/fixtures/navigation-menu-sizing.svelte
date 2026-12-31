<!--
  Sizing trees by `variant`: `dynamic` (nested content that grows), `keep-open` and `keep-closed`
  (kept-mounted sized panels), `top-link` and `exit` (scoped popup and content animation styles).
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		variant,
		initialContentStage = 0,
		onOpenChangeComplete,
	}: {
		variant: "dynamic" | "keep-open" | "keep-closed" | "top-link" | "exit";
		initialContentStage?: number;
		onOpenChangeComplete?: (open: boolean) => void;
	} = $props();

	// svelte-ignore state_referenced_locally
	let contentStage = $state(initialContentStage);
	const animated = $derived(variant === "top-link" || variant === "exit");
</script>

<svelte:head>
	{#if variant === "top-link" || variant === "exit"}
		<style>
			.test-navigation-menu-popup {
				transition-property: opacity, transform, width, height;
				transition-duration: 350ms;
				transition-timing-function: cubic-bezier(0.22, 1, 0.36, 1);
			}
			.test-navigation-menu-popup[data-starting-style],
			.test-navigation-menu-popup[data-ending-style] {
				opacity: 0;
				transform: scale(0.9);
			}
			.test-navigation-menu-popup[data-ending-style] {
				transition-property: opacity, transform;
				transition-duration: 150ms;
				transition-timing-function: ease;
			}
			.test-navigation-menu-content {
				transition:
					opacity 175ms ease,
					transform 350ms cubic-bezier(0.4, 0, 0.2, 1);
			}
			.test-navigation-menu-content[data-starting-style],
			.test-navigation-menu-content[data-ending-style] {
				opacity: 0;
			}
			.test-navigation-menu-content[data-starting-style][data-activation-direction="left"] {
				transform: translateX(-2rem);
			}
			.test-navigation-menu-content[data-starting-style][data-activation-direction="right"] {
				transform: translateX(2rem);
			}
			.test-navigation-menu-content[data-ending-style] {
				transition-duration: 175ms;
				transition-timing-function: ease;
			}
			.test-navigation-menu-content[data-ending-style][data-activation-direction="left"] {
				transform: translateX(2rem);
			}
			.test-navigation-menu-content[data-ending-style][data-activation-direction="right"] {
				transform: translateX(-2rem);
			}
		</style>
	{/if}
</svelte:head>

{#if variant === "dynamic"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-1">
					<NavigationMenu.Link href="#link-1">Link 1</NavigationMenu.Link>
					<NavigationMenu.Root defaultValue="nested-item-1">
						<NavigationMenu.List>
							<NavigationMenu.Item value="nested-item-1">
								<NavigationMenu.Trigger data-testid="nested-trigger-1">
									Nested Item 1
								</NavigationMenu.Trigger>
								<NavigationMenu.Content data-testid="nested-popup-1">
									<button
										type="button"
										data-testid="insert-content"
										onclick={() => (contentStage = Math.min(contentStage + 1, 2))}
									>
										Insert content
									</button>
									{#if contentStage >= 1}
										<div data-testid="extra-content">
											<NavigationMenu.Link href="#nested-link-1">Nested Link 1</NavigationMenu.Link>
											<NavigationMenu.Link href="#nested-link-2">Nested Link 2</NavigationMenu.Link>
											<NavigationMenu.Link href="#nested-link-3">Nested Link 3</NavigationMenu.Link>
										</div>
									{/if}
									{#if contentStage >= 2}
										<div data-testid="extra-content-2">
											<NavigationMenu.Link href="#nested-link-4">Nested Link 4</NavigationMenu.Link>
											<NavigationMenu.Link href="#nested-link-5">Nested Link 5</NavigationMenu.Link>
										</div>
									{/if}
								</NavigationMenu.Content>
							</NavigationMenu.Item>
						</NavigationMenu.List>
						<NavigationMenu.Viewport />
					</NavigationMenu.Root>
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
{:else}
	<NavigationMenu.Root
		defaultValue={variant === "keep-open" ? "item-1" : undefined}
		{onOpenChangeComplete}
	>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-product">Product</NavigationMenu.Trigger>
				<NavigationMenu.Content
					keepMounted={!animated}
					class={animated ? "test-navigation-menu-content" : undefined}
				>
					<div style="width: 675px; height: 220px">Product panel</div>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
			{#if variant === "top-link"}
				<NavigationMenu.Item>
					<NavigationMenu.Link href="#top-level-link" data-testid="top-level-link">
						Top level link
					</NavigationMenu.Link>
				</NavigationMenu.Item>
			{/if}
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger data-testid="trigger-learn">Learn</NavigationMenu.Trigger>
				<NavigationMenu.Content
					keepMounted={!animated}
					class={animated ? "test-navigation-menu-content" : undefined}
				>
					<div style="width: 500px; height: 180px">Learn panel</div>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		<NavigationMenu.Portal keepMounted={variant === "keep-closed" || variant === "top-link"}>
			<NavigationMenu.Positioner data-testid="positioner">
				<NavigationMenu.Popup
					data-testid="popup-root"
					class={animated ? "test-navigation-menu-popup" : undefined}
				>
					<NavigationMenu.Viewport />
				</NavigationMenu.Popup>
			</NavigationMenu.Positioner>
		</NavigationMenu.Portal>
	</NavigationMenu.Root>
{/if}
