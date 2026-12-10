<!--
  The "keeps the matching items mounted" tree: each item's text is a span that records
  every element created for it, so a remount shows up as a second node.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	type Label = "Rename" | "Copy";

	let { nodes }: { nodes: Record<Label, Set<Element>> } = $props();

	function track(label: Label) {
		return (node: Element) => {
			nodes[label].add(node);
		};
	}
</script>

<Menu.FilterProvider defaultValue="e">
	<Menu.Root>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item><span {@attach track("Rename")}>Rename</span></Menu.Item>
						<Menu.Item><span {@attach track("Copy")}>Copy</span></Menu.Item>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
