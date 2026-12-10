<!--
  The MenuFilterRoot.test.tsx "supports a detached trigger in a filterable menu": a
  filterable menu attached to a handle, with its "Fruit" trigger (`id="fruit-trigger"`) rendered
  outside the root.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	const handle = Menu.createHandle();
</script>

<Menu.FilterProvider>
	<Menu.Root {handle}>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter fruit" />
					<Menu.List data-testid="list">
						<Menu.Item>Apple</Menu.Item>
					</Menu.List>
					<Menu.Empty>No fruit found</Menu.Empty>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
<Menu.Trigger id="fruit-trigger" {handle}>Fruit</Menu.Trigger>
