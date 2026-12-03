<!-- "uses the layout viewport" tree: a Positioner in a Portal of an open Root. -->
<script lang="ts">
	import { NavigationMenu } from "#lib/components/navigation-menu/index.js";
</script>

<NavigationMenu.Root value="test">
	<NavigationMenu.Portal>
		<NavigationMenu.Positioner />
	</NavigationMenu.Portal>
</NavigationMenu.Root>
