<!--
  The "re-filters an item whose rendered text changes while it is hidden" App: an open
  filterable menu whose first item renders the App's `label` ("Archive"), with a "rename" button
  inside the popup (so pressing it does not dismiss the menu) that changes it to "Rename".
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let label = $state("Archive");
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<button type="button" onclick={() => (label = "Rename")}>rename</button>
					<Menu.List>
						<Menu.Item>{label}</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
