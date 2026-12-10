<!--
  The NavigationMenu.List tests' trees: with `variant="vertical"`, a vertical menu with one item
  inside a `<div>` that records the key presses reaching it (`onOuterKeyDown`); with
  `variant="removal"`, three items whose first is rendered while `showFirst`.
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let {
		variant,
		showFirst = true,
		onOuterKeyDown,
	}: {
		variant: "vertical" | "removal";
		showFirst?: boolean;
		onOuterKeyDown?: (event: KeyboardEvent) => void;
	} = $props();
</script>

{#if variant === "vertical"}
	<div role="presentation" onkeydown={onOuterKeyDown}>
		<NavigationMenu.Root orientation="vertical">
			<NavigationMenu.List data-testid="list">
				<NavigationMenu.Item>
					<NavigationMenu.Trigger>Item</NavigationMenu.Trigger>
				</NavigationMenu.Item>
			</NavigationMenu.List>
		</NavigationMenu.Root>
	</div>
{:else}
	<NavigationMenu.Root>
		<NavigationMenu.List>
			{#if showFirst}
				<NavigationMenu.Item>
					<NavigationMenu.Trigger data-testid="first">One</NavigationMenu.Trigger>
				</NavigationMenu.Item>
			{/if}
			<NavigationMenu.Item>
				<NavigationMenu.Trigger data-testid="middle">Two</NavigationMenu.Trigger>
			</NavigationMenu.Item>
			<NavigationMenu.Item>
				<NavigationMenu.Trigger data-testid="last">Three</NavigationMenu.Trigger>
			</NavigationMenu.Item>
		</NavigationMenu.List>
	</NavigationMenu.Root>
{/if}
