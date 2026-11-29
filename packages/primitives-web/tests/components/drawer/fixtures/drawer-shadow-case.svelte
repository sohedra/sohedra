<!--
  DrawerViewport.test.tsx's shadow-root trees and a keyboard variant: an open drawer whose Portal
  renders into `container` (a shadow root). `variant` "targets": a target and a
  `data-sohedra-swipe-ignore` element; "real": a 200px popup at the top left; "keyboard": a
  non-modal drawer with Drawer.VirtualKeyboardProvider and an input.
-->
<script lang="ts">
	import { Drawer } from "#lib/components/drawer/index.js";

	let { container, variant }: { container: ShadowRoot; variant: "targets" | "real" | "keyboard" } =
		$props();
</script>

{#if variant === "keyboard"}
	<Drawer.Root open modal={false}>
		<Drawer.VirtualKeyboardProvider>
			<Drawer.Portal {container}>
				<Drawer.Viewport>
					<Drawer.Popup initialFocus={false}>
						<input data-testid="input" type="text" />
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.VirtualKeyboardProvider>
	</Drawer.Root>
{:else}
	<Drawer.Root open swipeDirection="down">
		<Drawer.Portal {container}>
			<Drawer.Backdrop data-testid="backdrop" />
			<Drawer.Viewport>
				{#if variant === "targets"}
					<Drawer.Popup>
						<div data-testid="target">Target</div>
						<div data-sohedra-swipe-ignore data-testid="ignored">Ignore</div>
					</Drawer.Popup>
				{:else}
					<Drawer.Popup
						data-testid="popup"
						style="position: fixed; top: 0; left: 0; width: 200px; height: 200px"
					>
						Content
					</Drawer.Popup>
				{/if}
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{/if}
