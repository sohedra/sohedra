<!--
  A filterable menu whose list holds a filterable "Share" submenu (the tab and click cases).
  `inputs` adds an input before and after the menu; `withDelete` adds a parent item after the
  submenu.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuRootProps, MenuSubmenuTriggerProps } from "#lib/components/menu/menu-types.js";

	let {
		rootProps = {},
		submenuTriggerProps = {},
		popupClass,
		inputs = false,
		withDelete = false,
		submenuItems = ["Email"],
	}: {
		rootProps?: Partial<MenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps>;
		popupClass?: string;
		inputs?: boolean;
		withDelete?: boolean;
		submenuItems?: string[];
	} = $props();
</script>

<div>
	{#if inputs}<input />{/if}
	<Menu.FilterProvider>
		<Menu.Root {...rootProps}>
			<Menu.Trigger>Actions</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner>
					<Menu.Popup class={popupClass}>
						<Menu.Input aria-label="Filter actions" />
						<Menu.List>
							<Menu.FilterProvider>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger {...submenuTriggerProps}>Share</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner>
											<Menu.Popup class={popupClass}>
												<Menu.Input aria-label="Filter sharing options" />
												<Menu.List>
													{#each submenuItems as item (item)}
														<Menu.Item>{item}</Menu.Item>
													{/each}
												</Menu.List>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.FilterProvider>
							{#if withDelete}<Menu.Item>Delete</Menu.Item>{/if}
						</Menu.List>
					</Menu.Popup>
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menu.FilterProvider>
	{#if inputs}<input data-testid="after" />{/if}
</div>
