<!-- "shows the empty state after hydration when no items are rendered". -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.FilterProvider>
	<Menu.Root open>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.Empty data-testid="empty">No actions found</Menu.Empty>
					<Menu.List />
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
