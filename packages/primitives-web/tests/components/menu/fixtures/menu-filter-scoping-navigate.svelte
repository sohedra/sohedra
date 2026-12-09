<!-- An open filterable menu whose first item reports clicks (`onRenameClick`). -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { onRenameClick }: { onRenameClick?: () => void } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item onclick={() => onRenameClick?.()}>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
