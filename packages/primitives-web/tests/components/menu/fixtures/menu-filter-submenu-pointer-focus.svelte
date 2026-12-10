<!--
  The `Test` (MenuFilterSubmenuRoot.pointerFocus.test.tsx): a non-modal menu open by default
  (filterable with `filteredParent`) whose list holds a filterable submenu with `delay={0}` and
  `openOnHover`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let { filteredParent = false, openOnHover }: { filteredParent?: boolean; openOnHover?: boolean } =
		$props();
</script>

{#snippet menu()}
	<Menu.Root defaultOpen modal={false}>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					{#if filteredParent}<Menu.Input aria-label="Filter actions" />{/if}
					<Menu.List data-testid="parent-list">
						<Menu.FilterProvider>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger {openOnHover} delay={0}>More</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Input aria-label="Filter more actions" />
											<Menu.List>
												<Menu.Item>Share</Menu.Item>
											</Menu.List>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						</Menu.FilterProvider>
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if filteredParent}
	<Menu.FilterProvider>{@render menu()}</Menu.FilterProvider>
{:else}
	{@render menu()}
{/if}
