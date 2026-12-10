<!--
  The "filtered submenu trigger navigation" and IME trees of MenuFilterSubmenuRoot.test.tsx: a
  plain menu open by default with a filterable submenu "More" (`openOnHover={false}`), and with
  `withNext` an item after it.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { withNext = false }: { withNext?: boolean } = $props();
</script>

<Menu.Root defaultOpen>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup>
				<Menu.FilterProvider>
					<Menu.SubmenuRoot>
						<Menu.SubmenuTrigger openOnHover={false}>More</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup>
									<Menu.Input aria-label="Filter child actions" />
									<Menu.List>
										<Menu.Item>Child</Menu.Item>
									</Menu.List>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.FilterProvider>
				{#if withNext}<Menu.Item>Next</Menu.Item>{/if}
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>
