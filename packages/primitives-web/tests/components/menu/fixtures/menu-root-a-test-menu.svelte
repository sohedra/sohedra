<!-- The MenuRoot.test.tsx `ContainedTriggerMenu` and `DetachedTriggerMenu` (`variant`) over `TestMenuContents`. -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { DirectionProvider } from "#lib/components/direction-provider/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPopupProps,
		MenuPortalProps,
		MenuRootProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
		MenuTriggerProps,
		MenuTriggerState,
	} from "#lib/components/menu/menu-types.js";
	import type { RenderSnippetProps } from "#lib/foundation/kernel/index.js";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
		popupChildren,
		triggerRender,
		direction,
	}: {
		variant?: "contained" | "detached";
		open?: boolean;
		rootProps?: Partial<MenuRootProps>;
		triggerProps?: Partial<MenuTriggerProps>;
		portalProps?: Partial<MenuPortalProps>;
		popupProps?: Partial<MenuPopupProps>;
		submenuProps?: Partial<MenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps>;
		popupChildren?: Snippet;
		triggerRender?: Snippet<[RenderSnippetProps<MenuTriggerState>]>;
		direction?: "ltr" | "rtl";
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "detached" ? Menu.createHandle() : undefined;
</script>

{#snippet trigger()}
	<Menu.Trigger {handle} render={triggerRender} {...triggerProps}>Toggle</Menu.Trigger>
{/snippet}

<DirectionProvider {direction}>
	<Menu.Root bind:open {handle} {...rootProps}>
		{#if variant === "contained"}{@render trigger()}{/if}
		<Menu.Portal {...portalProps}>
			<Menu.Positioner data-testid="menu-positioner">
				<Menu.Popup data-testid="menu" {...popupProps}>
					{#if popupChildren}
						{@render popupChildren()}
					{:else}
						<Menu.Item data-testid="item-1">Item 1</Menu.Item>
						<Menu.Item data-testid="item-2">Item 2</Menu.Item>
						<Menu.Item data-testid="item-3" disabled>Item 3</Menu.Item>
						<Menu.SubmenuRoot {...submenuProps}>
							<Menu.SubmenuTrigger data-testid="submenu-trigger" {...submenuTriggerProps}>
								Item 4
							</Menu.SubmenuTrigger>
							<Menu.Portal>
								<Menu.Positioner>
									<Menu.Popup data-testid="submenu">
										<Menu.Item data-testid="item-4_1">Item 4.1</Menu.Item>
										<Menu.Item data-testid="item-4_2">Item 4.2</Menu.Item>
										<Menu.SubmenuRoot {...submenuProps}>
											<Menu.SubmenuTrigger
												data-testid="nested-submenu-trigger"
												{...submenuTriggerProps}
											>
												Item 4.3
											</Menu.SubmenuTrigger>
											<Menu.Portal>
												<Menu.Positioner>
													<Menu.Popup data-testid="nested-submenu">
														<Menu.Item data-testid="item-4_3_1">Item 4.3.1</Menu.Item>
														<Menu.Item data-testid="item-4_3_2">Item 4.3.2</Menu.Item>
													</Menu.Popup>
												</Menu.Positioner>
											</Menu.Portal>
										</Menu.SubmenuRoot>
									</Menu.Popup>
								</Menu.Positioner>
							</Menu.Portal>
						</Menu.SubmenuRoot>
						<Menu.Item data-testid="item-5">Item 5</Menu.Item>
					{/if}
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
	{#if variant === "detached"}{@render trigger()}{/if}
</DirectionProvider>
