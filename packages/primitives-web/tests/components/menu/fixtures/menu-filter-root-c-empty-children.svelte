<!-- "never mounts the Empty children while items match". -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	import NoResults from "./menu-filter-root-c-no-results.svelte";

	let { onEmptyMount }: { onEmptyMount: () => void } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.Empty>
						<NoResults onMount={onEmptyMount} />
					</Menu.Empty>
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
