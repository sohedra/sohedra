<!--
  DrawerRoot.test.tsx's detached-trigger cases: two triggers with a handle and payloads, a Root
  rendering the payload, and (`remountable`) buttons that unmount and remount the Root.
-->
<script lang="ts">
	import type { DrawerHandle } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let { handle, remountable = false }: { handle: DrawerHandle<number>; remountable?: boolean } =
		$props();

	let mounted = $state(true);
</script>

<Drawer.Trigger {handle} id="trigger-1" payload={1}>Trigger 1</Drawer.Trigger>
<Drawer.Trigger {handle} id="trigger-2" payload={2}>Trigger 2</Drawer.Trigger>
{#if !mounted}
	<button type="button" onclick={() => (mounted = true)}>Remount root</button>
{/if}
{#if mounted}
	<Drawer.Root {handle}>
		{#snippet children({ payload })}
			<span data-testid="payload">{payload ?? "No payload"}</span>
			<Drawer.Portal>
				<Drawer.Viewport>
					<Drawer.Popup data-testid="content">
						<span data-testid="popup-payload">{payload}</span>
						<Drawer.Close>Close</Drawer.Close>
						{#if remountable}
							<button type="button" onclick={() => (mounted = false)}>Unmount root</button>
						{/if}
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		{/snippet}
	</Drawer.Root>
{/if}
