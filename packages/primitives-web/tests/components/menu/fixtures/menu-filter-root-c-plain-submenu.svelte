<!-- A filterable menu with a plain submenu "Share" (Email). -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { list = false }: { list?: boolean } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.SubmenuRoot>
							<Menu.SubmenuTrigger delay={0}>Share</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									{#if list}
										<Menu.Popup>
											<Menu.List>
												<Menu.Item>Email</Menu.Item>
											</Menu.List>
										</Menu.Popup>
									{:else}
										<Menu.Popup data-testid="submenu-list">
											<Menu.Item>Email</Menu.Item>
										</Menu.Popup>
									{/if}
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
