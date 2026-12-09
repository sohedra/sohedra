<!-- The `TwoTriggerMenu` (MenuRoot.detached-triggers.test.tsx): two triggers for one menu, as Root children (`contained`) or outside the Root, connected with a handle (`detached`). -->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";

	let {
		mode,
		content = "submenu",
		firstItem = "Standalone",
		nestedItem = "Nested",
		submenuOpenOnHover,
		onNestedClick,
	}: {
		mode: "contained" | "detached";
		content?: "submenu" | "deep";
		firstItem?: string;
		nestedItem?: string;
		submenuOpenOnHover?: boolean;
		onNestedClick?: () => void;
	} = $props();

	const handle = Menu.createHandle();
</script>

{#snippet submenu()}
	<Menu.Portal>
		<Menu.Positioner data-testid="menu">
			<Menu.Popup>
				<Menu.Item>{firstItem}</Menu.Item>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger data-testid="submenu-trigger" openOnHover={submenuOpenOnHover}
						>More</Menu.SubmenuTrigger
					>
					<Menu.Portal>
						<Menu.Positioner data-testid="submenu">
							<Menu.Popup>
								<Menu.Item data-testid="submenu-item" onclick={onNestedClick}
									>{nestedItem}</Menu.Item
								>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#snippet deep()}
	<Menu.Portal>
		<Menu.Positioner data-testid="level-1">
			<Menu.Popup>
				<Menu.Item>Item 1</Menu.Item>
				<Menu.SubmenuRoot>
					<Menu.SubmenuTrigger data-testid="submenu-trigger-1">Level 2</Menu.SubmenuTrigger>
					<Menu.Portal>
						<Menu.Positioner data-testid="level-2">
							<Menu.Popup>
								<Menu.Item>Item 2</Menu.Item>
								<Menu.SubmenuRoot>
									<Menu.SubmenuTrigger data-testid="submenu-trigger-2">Level 3</Menu.SubmenuTrigger>
									<Menu.Portal>
										<Menu.Positioner data-testid="level-3">
											<Menu.Popup>
												<Menu.Item>Deep Item</Menu.Item>
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.SubmenuRoot>
							</Menu.Popup>
						</Menu.Positioner>
					</Menu.Portal>
				</Menu.SubmenuRoot>
			</Menu.Popup>
		</Menu.Positioner>
	</Menu.Portal>
{/snippet}

{#snippet menuContent()}
	{#if content === "deep"}{@render deep()}{:else}{@render submenu()}{/if}
{/snippet}

<div>
	{#if mode === "contained"}
		<Menu.Root>
			<Menu.Trigger>Trigger 1</Menu.Trigger>
			<Menu.Trigger>Trigger 2</Menu.Trigger>
			{@render menuContent()}
		</Menu.Root>
	{:else}
		<Menu.Trigger {handle}>Trigger 1</Menu.Trigger>
		<Menu.Trigger {handle}>Trigger 2</Menu.Trigger>
		<Menu.Root {handle}>{@render menuContent()}</Menu.Root>
	{/if}
	{#if content === "deep"}<button data-testid="outside">Outside</button>{/if}
</div>
