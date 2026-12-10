<!--
  One menu positioner of each kind, picked by `kind`: a kept-mounted context menu's, an open
  menubar menu's, or an open submenu's (given `collisionAvoidance`).
-->
<script lang="ts">
	import { ContextMenu } from "#lib/components/context-menu/index.js";
	import { Menu } from "#lib/components/menu/index.js";
	import { Menubar } from "#lib/components/menubar/index.js";

	let {
		kind,
		collisionAvoidance,
	}: {
		kind: "context-menu" | "menubar" | "submenu";
		collisionAvoidance?: Menu.Positioner.Props["collisionAvoidance"];
	} = $props();
</script>

{#if kind === "context-menu"}
	<ContextMenu.Root>
		<ContextMenu.Trigger>Area</ContextMenu.Trigger>
		<ContextMenu.Portal keepMounted>
			<ContextMenu.Positioner data-testid="positioner">
				<ContextMenu.Popup />
			</ContextMenu.Positioner>
		</ContextMenu.Portal>
	</ContextMenu.Root>
{:else if kind === "menubar"}
	<Menubar>
		<Menu.Root open>
			<Menu.Trigger>File</Menu.Trigger>
			<Menu.Portal>
				<Menu.Positioner data-testid="positioner">
					<Menu.Popup />
				</Menu.Positioner>
			</Menu.Portal>
		</Menu.Root>
	</Menubar>
{:else}
	<Menu.Root open>
		<Menu.Trigger>Actions</Menu.Trigger>
		<Menu.Portal>
			<Menu.Positioner>
				<Menu.Popup>
					<Menu.SubmenuRoot open>
						<Menu.SubmenuTrigger>More</Menu.SubmenuTrigger>
						<Menu.Portal>
							<Menu.Positioner data-testid="positioner" {collisionAvoidance}>
								<Menu.Popup />
							</Menu.Positioner>
						</Menu.Portal>
					</Menu.SubmenuRoot>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/if}
