<!--
  The `Test` (MenuFilterRoot.initialHighlight.test.tsx): a filterable menu whose first item
  is disabled. `openOnHover` goes on the trigger, `onInputFocus` on the input.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { openOnHover, onInputFocus }: { openOnHover?: boolean; onInputFocus?: () => void } =
		$props();
</script>

<Menu.FilterProvider>
	<Menu.Root>
		<Menu.Trigger {openOnHover} delay={0}>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" onfocus={() => onInputFocus?.()} />
					<Menu.Empty>No actions found.</Menu.Empty>
					<Menu.List>
						<Menu.Item disabled>Unavailable</Menu.Item>
						<Menu.Item>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
