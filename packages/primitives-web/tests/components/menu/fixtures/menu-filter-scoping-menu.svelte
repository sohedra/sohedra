<!-- The `FilterableMenu` (MenuFilterRoot.scoping.test.tsx): an open filterable menu with three items, an empty state and an optional `submenu` in its list (`plain`: a plain submenu;… -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuFilterProviderProps } from "#lib/components/menu/menu-types.js";

	let {
		providerProps = {},
		controlledValue,
		submenu = "none",
	}: {
		providerProps?: Partial<MenuFilterProviderProps>;
		controlledValue?: string;
		submenu?: "none" | "plain" | "plain-input" | "filter";
	} = $props();
</script>

{#snippet menu()}
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" />
					<Menu.List>
						<Menu.Item>Rename</Menu.Item>
						<Menu.Item>Delete</Menu.Item>
						<Menu.Item>Duplicate</Menu.Item>
						{#if submenu === "plain"}
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Item>Projects</Menu.Item>
											<Menu.Item>Archive</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						{:else if submenu === "plain-input"}
							<Menu.SubmenuRoot defaultOpen>
								<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner>
										<Menu.Popup>
											<Menu.Input aria-label="Filter folders" />
											<Menu.Item>Projects</Menu.Item>
										</Menu.Popup>
									</Menu.Positioner>
								</Menu.Portal>
							</Menu.SubmenuRoot>
						{:else if submenu === "filter"}
							<Menu.FilterProvider>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger>Move to</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup>
												<Menu.Input aria-label="Filter folders" />
												<Menu.List>
													<Menu.Item>Projects</Menu.Item>
													<Menu.Item>Archive</Menu.Item>
												</Menu.List>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.FilterProvider>
						{/if}
					</Menu.List>
					<Menu.Empty>No results</Menu.Empty>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/snippet}

{#if controlledValue !== undefined}
	<Menu.FilterProvider bind:value={() => controlledValue, () => {}} {...providerProps}>
		{@render menu()}
	</Menu.FilterProvider>
{:else}
	<Menu.FilterProvider {...providerProps}>
		{@render menu()}
	</Menu.FilterProvider>
{/if}
