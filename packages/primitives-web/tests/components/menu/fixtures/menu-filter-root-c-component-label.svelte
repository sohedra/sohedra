<!--
  "keeps component-rendered item text after the item is filtered out": a controlled query, and an
  item whose text a child element renders (the `Label` component).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let query = $state("");
</script>

<Menu.FilterProvider value={query} onValueChange={(next) => (query = next)}>
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item><span>Rename</span></Menu.Item>
						<Menu.Item>Delete</Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
