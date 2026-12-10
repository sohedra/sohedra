<!-- The two groups in a filterable list. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.FilterProvider>
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Group data-testid="file-group">
							<Menu.GroupLabel>File</Menu.GroupLabel>
							<Menu.Item>Save</Menu.Item>
						</Menu.Group>
						<Menu.Group data-testid="manage-group">
							<Menu.GroupLabel>Manage</Menu.GroupLabel>
							<Menu.Item>Rename</Menu.Item>
						</Menu.Group>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
