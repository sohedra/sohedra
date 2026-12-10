<!-- An open filterable menu without a Menu.Input (the development warning). -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.FilterProvider>
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
