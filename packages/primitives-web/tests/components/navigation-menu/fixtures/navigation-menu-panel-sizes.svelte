<!--
  Two items whose panels differ in size (`Wide` 700×400, `Narrow` 300×200) in a popup sized by its
  variables with a width and height transition, which the sizing fixture's panels can't show:
  `rootProps` go on the Root (a controlled `value`), `keepMountedPortal` on the Portal.
-->
<script lang="ts">
	import {
		NavigationMenu,
		type NavigationMenuRootProps,
	} from "#lib/components/navigation-menu/index.js";

	let {
		rootProps = {},
		keepMountedPortal = false,
	}: { rootProps?: NavigationMenuRootProps; keepMountedPortal?: boolean } = $props();
</script>

<svelte:head>
	<style>
		.test-navigation-menu-sized-popup {
			transition:
				width 100ms,
				height 100ms;
			width: var(--popup-width);
			height: var(--popup-height);
		}
	</style>
</svelte:head>

<NavigationMenu.Root {...rootProps}>
	<NavigationMenu.List style="display: flex">
		<NavigationMenu.Item value="wide">
			<NavigationMenu.Trigger>Wide</NavigationMenu.Trigger>
			<NavigationMenu.Content>
				<div style="width: 700px; height: 400px">Wide panel</div>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
		<NavigationMenu.Item value="narrow">
			<NavigationMenu.Trigger>Narrow</NavigationMenu.Trigger>
			<NavigationMenu.Content>
				<div style="width: 300px; height: 200px">Narrow panel</div>
			</NavigationMenu.Content>
		</NavigationMenu.Item>
	</NavigationMenu.List>
	<NavigationMenu.Portal keepMounted={keepMountedPortal}>
		<NavigationMenu.Positioner data-testid="positioner">
			<NavigationMenu.Popup data-testid="popup" class="test-navigation-menu-sized-popup">
				<NavigationMenu.Viewport />
			</NavigationMenu.Popup>
		</NavigationMenu.Positioner>
	</NavigationMenu.Portal>
</NavigationMenu.Root>
