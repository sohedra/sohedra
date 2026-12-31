<!-- The menus of MenuSubmenuTrigger.test.tsx and its screen reader tests in one component: a menu (with or without a Menu.Trigger) whose popup holds items, a submenu and more items. -->
<script lang="ts">
	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuRootProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerLabel = "Actions",
		withTrigger = true,
		parentTestId = "parent-menu",
		beforeItems = [],
		afterItems = [],
		submenuRootProps = {},
		submenuTriggerProps = {},
		submenuTriggerLabel = "More",
		withIcon = false,
		withSubmenuPortal = true,
		submenuContainer,
		submenuTestId = "submenu",
		submenuItems = ["Alpha"],
		direction,
	}: {
		open?: boolean;
		rootProps?: Partial<MenuRootProps>;
		triggerLabel?: string;
		withTrigger?: boolean;
		parentTestId?: string;
		beforeItems?: string[];
		afterItems?: string[];
		submenuRootProps?: Partial<MenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps> & Record<string, unknown>;
		submenuTriggerLabel?: string;
		withIcon?: boolean;
		withSubmenuPortal?: boolean;
		submenuContainer?: HTMLElement | ShadowRoot;
		submenuTestId?: string;
		submenuItems?: string[];
		direction?: "ltr" | "rtl";
	} = $props();
</script>

<DirectionProvider {direction}>
	<Menu.Root bind:open {...rootProps}>
		{#if withTrigger}<Menu.Trigger>{triggerLabel}</Menu.Trigger>{/if}
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup data-testid={parentTestId}>
					{#each beforeItems as item (item)}<Menu.Item>{item}</Menu.Item>{/each}
					<Menu.SubmenuRoot {...submenuRootProps}>
						<Menu.SubmenuTrigger {...submenuTriggerProps}>
							{submenuTriggerLabel}{#if withIcon}
								<span data-testid="icon">▸</span>
							{/if}
						</Menu.SubmenuTrigger>
						{#if withSubmenuPortal}
							<Menu.Portal container={submenuContainer}>
								<Menu.Positioner>
									<Menu.Popup data-testid={submenuTestId}>
										{#each submenuItems as item (item)}<Menu.Item>{item}</Menu.Item>{/each}
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						{/if}
					</Menu.SubmenuRoot>
					{#each afterItems as item (item)}<Menu.Item>{item}</Menu.Item>{/each}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
</DirectionProvider>
