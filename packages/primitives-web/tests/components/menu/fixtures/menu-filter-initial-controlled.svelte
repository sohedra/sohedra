<!--
  The `ControlledTest`: the fixture owns `open` (`open` + `onOpenChange: setOpen` is a
  binding) unless the `open` prop overrides it.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { open }: { open?: boolean } = $props();

	let internal = $state(false);
</script>

<Menu.FilterProvider>
	<Menu.Root bind:open={() => open ?? internal, (next) => (internal = next ?? false)}>
		<Menu.Trigger>Actions</Menu.Trigger>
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
