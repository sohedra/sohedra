<!--
  A filterable menu whose list holds plain items (`rootItems`) and then a filterable submenu
  (`submenuLabel`, with its own input and `submenuItems`): the `HoverMenu`,
  `SubmenuHighlightMenu` and the inline trees of `describe('focus ownership inside the popup')`.
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuInputProps,
		MenuPopupProps,
		MenuPositionerProps,
		MenuRootProps,
		MenuSubmenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		rootProps = { defaultOpen: true },
		positionerProps = {},
		rootInputProps = {},
		rootItems = [],
		submenuLabel = "Move to folder",
		submenuInputLabel = "Filter folders",
		submenuItems = ["Documents"],
		submenuTriggerProps = { delay: 0 },
		submenuPositionerProps = {},
		submenuPopupProps = {},
	}: {
		rootProps?: Partial<MenuRootProps>;
		positionerProps?: Partial<MenuPositionerProps>;
		rootInputProps?: Partial<MenuInputProps>;
		rootItems?: string[];
		submenuLabel?: string;
		submenuInputLabel?: string;
		submenuItems?: string[];
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps>;
		submenuPositionerProps?: Partial<MenuPositionerProps>;
		submenuPopupProps?: Partial<MenuPopupProps>;
	} = $props();
</script>

<Menu.FilterProvider>
	<Menu.Root {...rootProps}>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner {...positionerProps}>
				<Menu.Popup>
					<Menu.Input aria-label="Filter actions" {...rootInputProps} />
					<Menu.List>
						{#each rootItems as item (item)}
							<Menu.Item>{item}</Menu.Item>
						{/each}
						<Menu.FilterProvider>
							<Menu.SubmenuRoot>
								<Menu.SubmenuTrigger {...submenuTriggerProps}>{submenuLabel}</Menu.SubmenuTrigger>
								<Menu.Portal>
									<Menu.Positioner {...submenuPositionerProps}>
										<Menu.Popup {...submenuPopupProps}>
											<Menu.Input aria-label={submenuInputLabel} />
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
					</Menu.List>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</Menu.FilterProvider>
