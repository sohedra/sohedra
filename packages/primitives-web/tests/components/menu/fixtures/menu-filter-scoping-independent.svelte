<!-- A filterable menu whose popup holds an independent, default-open plain menu. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
</script>

<Menu.FilterProvider>
	<Menu.Root open>
		<Menu.Trigger>Parent</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter parent" />
					<Menu.List>
						<Menu.Item>Parent action</Menu.Item>
					</Menu.List>
					<Menu.Root defaultOpen>
						<Menu.Trigger>Independent</Menu.Trigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Item>Independent action</Menu.Item>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.Root>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
