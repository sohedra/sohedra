<!--
  Parts rendered where they can't work, for the "throws a descriptive error" tests, by `variant`:
  a List outside a Root, a Positioner outside a Portal, an Arrow outside a Positioner, an Icon
  outside an Item.
-->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";

	let { variant }: { variant: "list" | "positioner" | "arrow" | "icon" } = $props();
</script>

{#if variant === "list"}
	<NavigationMenu.List />
{:else if variant === "positioner"}
	<NavigationMenu.Root value="test">
		<NavigationMenu.Positioner />
	</NavigationMenu.Root>
{:else if variant === "arrow"}
	<NavigationMenu.Root>
		<NavigationMenu.Arrow />
	</NavigationMenu.Root>
{:else}
	<NavigationMenu.Root>
		<NavigationMenu.Icon />
	</NavigationMenu.Root>
{/if}
