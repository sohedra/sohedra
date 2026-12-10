<!-- "preserves modifiers when the input activates a link item". -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { onclick }: { onclick: (event: MouseEvent) => void } = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.LinkItem href="#docs" {onclick}>Docs</Menu.LinkItem>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
