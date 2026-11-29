<!--
  DrawerRoot.test.tsx's CloseWatcher `TestDrawer` and `SteppedDrawer`: with `stepped`, each
  cancelable close request steps the content back instead of closing (`controlled` binds `open`).
-->
<script lang="ts">
	import type { DrawerRootChangeEventDetails } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		onOpenChange,
		stepped = false,
		controlled = false,
	}: {
		onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
		stepped?: boolean;
		controlled?: boolean;
	} = $props();

	let open = $state(true);
	let step = $state(2);

	function handleOpenChange(next: boolean, details: DrawerRootChangeEventDetails) {
		onOpenChange?.(next, details);
		if (stepped && step > 0 && (details.event as Event).cancelable) {
			details.cancel();
			step -= 1;
		}
	}
</script>

{#if controlled}
	<Drawer.Root bind:open onOpenChange={handleOpenChange}>
		<Drawer.Portal>
			<Drawer.Viewport><Drawer.Popup>step {step}</Drawer.Popup></Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{:else}
	<Drawer.Root defaultOpen onOpenChange={handleOpenChange}>
		<Drawer.Portal>
			<Drawer.Viewport>
				<Drawer.Popup>{stepped ? `step ${step}` : "Drawer"}</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{/if}
