<!-- The inline filter with a preview of the highlighted item's label. -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { onActivate }: { onActivate: (name: string) => void } = $props();

	let highlightedLabel: string | undefined = $state();
</script>

<Menu.FilterProvider autoHighlight="always" filter={(text, query) => text.includes(query)}>
	<Menu.Root defaultOpen onItemHighlighted={(_, details) => (highlightedLabel = details.label)}>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item onclick={() => onActivate("Rename")}>Rename</Menu.Item>
						<Menu.Item onclick={() => onActivate("Delete")}>Delete</Menu.Item>
					</Menu.List>
					<div data-testid="preview">{highlightedLabel}</div>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
