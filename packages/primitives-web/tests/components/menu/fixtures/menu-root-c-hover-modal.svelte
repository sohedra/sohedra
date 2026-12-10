<!-- MenuRoot.test.tsx's "treats hover-opened menus as modal after a click" tree. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root>
	<Menu.Trigger openOnHover delay={0}>Toggle</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner data-testid="positioner">
			<Menu.Popup>
				<Menu.Item>Item 1</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
