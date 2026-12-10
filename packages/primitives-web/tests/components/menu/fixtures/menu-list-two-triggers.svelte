<!-- The `TwoTriggers` (MenuList.test.tsx): two detached triggers for a menu with a list. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	const handle = Menu.createHandle();
</script>

<Menu.Trigger {handle}>First</Menu.Trigger>
<Menu.Trigger {handle}>Second</Menu.Trigger>
<Menu.Root {handle}>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.List data-testid="list">
					<Menu.Item>Rename</Menu.Item>
				</Menu.List>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
