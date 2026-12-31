<!--
  A Root reached through a handle, with triggers outside it that carry ids, for the requests a test
  makes through the handle; the demo's trigger is inside its Root. `request` opens the menu by its
  first trigger from a component before the Root (`before-root`) or after it (`after-root`).
-->
<script lang="ts">
	import { Menu } from "#lib/components/menu/index.js";
	import type { MenuHandle, MenuRootProps } from "#lib/components/menu/menu-types.js";

	import MenuOpenRequest from "./menu-open-request.svelte";

	let {
		handle,
		triggers = [{ id: "trigger", text: "Trigger" }],
		rootProps = {},
		keepMounted = false,
		showRoot = true,
		request,
	}: {
		handle: MenuHandle<unknown>;
		triggers?: { id: string; text: string }[];
		rootProps?: Partial<MenuRootProps<unknown>>;
		keepMounted?: boolean;
		/** Whether the Root renders; the triggers stay. */
		showRoot?: boolean;
		request?: "before-root" | "after-root";
	} = $props();
</script>

{#each triggers as trigger (trigger.id)}
	<Menu.Trigger {handle} id={trigger.id}>{trigger.text}</Menu.Trigger>
{/each}
{#if request === "before-root"}
	<MenuOpenRequest {handle} triggerId={triggers[0]!.id} when="render" />
{/if}
{#if showRoot}
	<Menu.Root {handle} {...rootProps}>
		<Menu.Portal {keepMounted}>
			<Menu.Positioner>
				<Menu.Popup data-testid="popup">
					<Menu.Item>Item</Menu.Item>
				</Menu.Popup>
			</Menu.Positioner>
		</Menu.Portal>
	</Menu.Root>
{/if}
{#if request === "after-root"}
	<MenuOpenRequest {handle} triggerId={triggers[0]!.id} when="effect" />
{/if}
