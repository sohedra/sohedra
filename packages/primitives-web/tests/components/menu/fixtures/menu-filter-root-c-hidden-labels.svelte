<!--
  "does not repeat matching when navigating past hidden component labels": 20 items whose text a
  child element renders; only the first two match the initial query.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { filter }: { filter: (text: string, query: string) => boolean } = $props();

	const labels = Array.from({ length: 20 }, (_, index) =>
		index < 2 ? `Match ${index}` : `Hidden ${index}`,
	);
</script>

<Menu.FilterProvider {filter} autoHighlight="always" defaultValue="Match">
	<Menu.Root defaultOpen>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						{#each labels as label (label)}
							<Menu.Item><span>{label}</span></Menu.Item>
						{/each}
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
