<!-- The `App` with a controlled query held in state. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let query = $state("");
</script>

<Menu.FilterProvider autoHighlight bind:value={query}>
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
