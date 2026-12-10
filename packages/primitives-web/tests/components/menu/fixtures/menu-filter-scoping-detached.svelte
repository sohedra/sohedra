<!--
  A filterable menu opened through a handle. By default the trigger is detached (outside the
  root); `insideRoot` renders the handle's trigger inside an open root instead (the warning
  case).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { insideRoot = false }: { insideRoot?: boolean } = $props();

	const handle = Menu.createHandle();
</script>

{#if !insideRoot}
	<Menu.Trigger {handle}>Actions</Menu.Trigger>
{/if}
<Menu.FilterProvider>
	<Menu.Root {handle} open={insideRoot ? true : undefined}>
		{#if insideRoot}
			<Menu.Trigger {handle}>Actions</Menu.Trigger>
		{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
