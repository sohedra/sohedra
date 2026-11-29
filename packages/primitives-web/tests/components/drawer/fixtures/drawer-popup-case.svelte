<!--
  DrawerPopup.test.tsx's single-drawer trees: `variant` "no-viewport" (a Popup straight in the
  Portal), "focus" (a page input and a non-modal drawer with a trigger and an input),
  "keys" (an open drawer whose Portal, an ancestor of the popup in the DOM, has a keydown
  handler: React's wrapper element sees the portalled popup's keys through the React tree),
  "empty-render" (an open non-modal drawer whose Popup `render` snippet renders nothing).
-->
<script lang="ts">
	import type { DrawerPopupProps } from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		variant,
		popupProps = {},
		onWrapperKeyDown,
	}: {
		variant: "no-viewport" | "focus" | "keys" | "empty-render";
		popupProps?: Partial<DrawerPopupProps>;
		onWrapperKeyDown?: (event: KeyboardEvent) => void;
	} = $props();
</script>

{#if variant === "no-viewport"}
	<Drawer.Root open>
		<Drawer.Portal><Drawer.Popup>Drawer</Drawer.Popup></Drawer.Portal>
	</Drawer.Root>
{:else if variant === "focus"}
	<input aria-label="Page input" />
	<Drawer.Root modal={false}>
		<Drawer.Trigger>Open</Drawer.Trigger>
		<Drawer.Portal>
			<Drawer.Viewport>
				<Drawer.Popup data-testid="popup" {...popupProps}>
					<input data-testid="popup-input" />
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{:else if variant === "empty-render"}
	<Drawer.Root open modal={false}>
		<Drawer.Portal>
			<Drawer.Viewport>
				<Drawer.Popup>
					{#snippet render()}{/snippet}
					Drawer
				</Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{:else}
	<Drawer.Root open modal={false}>
		<Drawer.Portal onkeydown={onWrapperKeyDown}>
			<Drawer.Viewport>
				<Drawer.Popup><input aria-label="Field" /></Drawer.Popup>
			</Drawer.Viewport>
		</Drawer.Portal>
	</Drawer.Root>
{/if}
