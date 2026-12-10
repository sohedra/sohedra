<!-- The MenuRoot.test.tsx `hover opening` tree: a hover trigger 24px away from its popup. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.Root modal={false}>
	<Menu.Trigger data-testid="trigger" openOnHover delay={0}>Open</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner sideOffset={24}>
			<Menu.Popup data-testid="popup">
				<Menu.Item data-testid="item">One</Menu.Item>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
