<!--
  A plain "Actions" menu, open, with a filterable "Move to" submenu open by default whose app holds
  the query. `external` turns the provider's filter off, filters the folders in the app and animates
  the submenu out for 10s, with the root held open.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		onValueChange,
		external = false,
	}: { onValueChange: (value: string, reason: string) => void; external?: boolean } = $props();

	const folders = ["Projects", "Photos", "Archive"];
	const { contains } = Menu.useFilter();

	let query = $state("");
	const shown = $derived(external ? folders.filter((folder) => contains(folder, query)) : folders);
</script>

<Menu.Root defaultOpen={!external} open={external ? true : undefined}>
	<Menu.Trigger>Actions</Menu.Trigger>
	<Menu.Portal>
		<Menu.Positioner>
			<Menu.Popup data-testid="parent-popup">
				<Menu.Item>Rename</Menu.Item>
				<Menu.FilterProvider
					filter={external ? null : undefined}
					value={query}
					onValueChange={(value, eventDetails) => {
						onValueChange(value, eventDetails.reason);
						query = value;
					}}
				>
					<Menu.SubmenuRoot defaultOpen>
						<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner>
								<Menu.Popup
									data-testid="submenu-popup"
									class={external ? "filter-submenu-external-exit-test" : undefined}
								>
									<Menu.Input aria-label="Filter folders" />
									<Menu.List data-testid="submenu-list">
										{#each external ? shown : ["Projects", "Archive"] as folder (folder)}
											<Menu.Item>{folder}</Menu.Item>
										{/each}
									</Menu.List>
								</Menu.Popup>
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.FilterProvider>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
</Menu.Root>

<style>
	@keyframes -global-filter-submenu-external-exit-test {
		to {
			opacity: 0;
		}
	}
	:global(.filter-submenu-external-exit-test[data-ending-style]) {
		animation: filter-submenu-external-exit-test 10s linear;
	}
</style>
