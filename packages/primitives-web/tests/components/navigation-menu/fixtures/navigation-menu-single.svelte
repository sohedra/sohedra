<!--
  The one-off trees of NavigationMenu tests, by `variant`:
  - `custom-list`: a List rendered as a `<div data-testid="custom-list">` with two items;
  - `falsy`: one item whose value is `itemValue` (a falsy value), with `onValueChange`.
-->
<script lang="ts">
	import {
		NavigationMenu,
		type NavigationMenuListState,
	} from "#lib/components/navigation-menu/index.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		variant,
		itemValue,
		onValueChange,
	}: {
		variant: "custom-list" | "falsy";
		itemValue?: unknown;
		onValueChange?: (value: unknown, details: unknown) => void;
	} = $props();
</script>

{#snippet customList({ props, children }: RenderSnippetProps<NavigationMenuListState>)}
	<div data-testid="custom-list" {...props}>{@render children?.()}</div>
{/snippet}

{#if variant === "custom-list"}
	<NavigationMenu.Root>
		<NavigationMenu.List render={customList}>
			<NavigationMenu.Item value="item">
				<NavigationMenu.Trigger>Trigger 1</NavigationMenu.Trigger>
				<NavigationMenu.Content>Content 1</NavigationMenu.Content>
			</NavigationMenu.Item>
			<NavigationMenu.Item value="item-2">
				<NavigationMenu.Trigger>Trigger 2</NavigationMenu.Trigger>
				<NavigationMenu.Content>Content 2</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		<NavigationMenu.Portal>
			<NavigationMenu.Positioner>
				<NavigationMenu.Popup>
					<NavigationMenu.Viewport />
				</NavigationMenu.Popup>
			</NavigationMenu.Positioner>
		</NavigationMenu.Portal>
	</NavigationMenu.Root>
{:else}
	<NavigationMenu.Root {onValueChange}>
		<NavigationMenu.List>
			<NavigationMenu.Item value={itemValue}>
				<NavigationMenu.Trigger data-testid="trigger-0">Zero</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-0">
					<NavigationMenu.Link href="#link-0">Zero link</NavigationMenu.Link>
				</NavigationMenu.Content>
			</NavigationMenu.Item>
		</NavigationMenu.List>
		<NavigationMenu.Portal>
			<NavigationMenu.Positioner>
				<NavigationMenu.Popup>
					<NavigationMenu.Viewport />
				</NavigationMenu.Popup>
			</NavigationMenu.Positioner>
		</NavigationMenu.Portal>
	</NavigationMenu.Root>
{/if}
