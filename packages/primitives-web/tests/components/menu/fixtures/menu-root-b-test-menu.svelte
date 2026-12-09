<!-- The MenuRoot.test.tsx `TestMenuContents` with `ContainedTriggerMenu` or `DetachedTriggerMenu` (`variant`). -->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Menu } from "#lib/components/menu/index.js";
	import type {
		MenuPopupProps,
		MenuPortalProps,
		MenuRootActions,
		MenuRootProps,
		MenuSubmenuRootProps,
		MenuSubmenuTriggerProps,
		MenuTriggerProps,
	} from "#lib/components/menu/menu-types.js";

	let {
		variant = "contained",
		open = $bindable(),
		rootProps = {},
		portalProps = {},
		popupProps = {},
		triggerProps = {},
		submenuProps = {},
		submenuTriggerProps = {},
		popupChildren,
		before,
		after,
	}: {
		variant?: "contained" | "detached";
		open?: boolean;
		rootProps?: Partial<MenuRootProps>;
		portalProps?: Partial<MenuPortalProps>;
		popupProps?: Partial<MenuPopupProps>;
		triggerProps?: Partial<MenuTriggerProps>;
		submenuProps?: Partial<MenuSubmenuRootProps>;
		submenuTriggerProps?: Partial<MenuSubmenuTriggerProps>;
		popupChildren?: Snippet;
		before?: Snippet;
		after?: Snippet;
	} = $props();

	// svelte-ignore state_referenced_locally
	const handle = variant === "detached" ? Menu.createHandle() : undefined;
	let root: MenuRootActions | undefined = $state();

	/** The `actionsRef.current.close()`. */
	export function close(): void {
		root?.close();
	}

	/** The `actionsRef.current.unmount()`. */
	export function unmount(): void {
		root?.unmount();
	}
</script>

{#snippet trigger()}
	<Menu.Trigger {handle} {...triggerProps}>Toggle</Menu.Trigger>
{/snippet}

{#snippet portal()}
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
{/snippet}

{@render before?.()}
{#if variant === "contained"}
	<Menu.Root bind:this={root} bind:open {...rootProps}>
		{@render trigger()}
		{@render portal()}
	</Menu.Root>
{:else}
	<Menu.Root bind:this={root} bind:open {handle} {...rootProps}>
		{@render portal()}
	</Menu.Root>
	{@render trigger()}
{/if}
{@render after?.()}
