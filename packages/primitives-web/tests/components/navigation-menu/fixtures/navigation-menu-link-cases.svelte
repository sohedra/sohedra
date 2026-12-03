<!--
  The NavigationMenu.Link tests' trees: with `variant="open"`, one item whose content holds
  "Link 1" (`closeOnClick` as given) in a portalled popup; with `variant="list"`, a link alone in
  an item of the list, `active` as given, named by `label`.
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		variant,
		closeOnClick,
		active,
		label = "Link",
	}: {
		variant: "open" | "list";
		closeOnClick?: boolean;
		active?: boolean;
		label?: string;
	} = $props();
</script>

{#if variant === "open"}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item value="item-1">
				<NavigationMenu.Trigger data-testid="trigger-1">Item 1</NavigationMenu.Trigger>
				<NavigationMenu.Content data-testid="popup-1">
					<NavigationMenu.Link href="#link-1" {closeOnClick}>Link 1</NavigationMenu.Link>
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
{:else}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			<NavigationMenu.Item>
				<NavigationMenu.Link href="#" {active}>{label}</NavigationMenu.Link>
			</NavigationMenu.Item>
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/if}
