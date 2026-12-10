<!--
  The `ReopenMenu`: an uncontrolled filterable menu with a trigger ("Actions") and the items
  Save, Save as and Delete; `appended` adds Recent at the end.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { appended = false }: { appended?: boolean } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Save</Menu.Item>
						<Menu.Item>Save as</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
						{#if appended}
							<Menu.Item>Recent</Menu.Item>
						{/if}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
