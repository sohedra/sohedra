<!--
  The canonical Drawer: a Root, its trigger, and Portal > (Backdrop) > Viewport > Popup with a
  Title, a Description and a Close, each part with its own props object. `open` is bindable and
  the way to set it.
-->
<script lang="ts">
	import type {
		DrawerBackdropProps,
		DrawerPopupProps,
		DrawerPortalProps,
		DrawerRootActions,
		DrawerRootProps,
		DrawerTriggerProps,
		DrawerViewportProps,
	} from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		open = $bindable(),
		rootProps = {},
		triggerProps = {},
		portalProps = {},
		popupProps = {},
		viewportProps = {},
		backdropProps,
		title = "Title",
		description = "Description",
		close = "Close",
		outsideButton = "Outside",
	}: {
		open?: boolean;
		rootProps?: Partial<DrawerRootProps>;
		triggerProps?: Partial<DrawerTriggerProps>;
		portalProps?: Partial<DrawerPortalProps>;
		popupProps?: Partial<DrawerPopupProps> & Record<`data-${string}`, unknown>;
		viewportProps?: Partial<DrawerViewportProps> & Record<`data-${string}`, unknown>;
		backdropProps?: Partial<DrawerBackdropProps> & Record<`data-${string}`, unknown>;
		title?: string;
		description?: string;
		close?: string;
		outsideButton?: string;
	} = $props();

	let root: DrawerRootActions | undefined = $state();

	/** The Root's `close()` and `unmount()`, for the popup suites. */
	export const rootActions = {
		close: () => root?.close(),
		unmount: () => root?.unmount(),
	};
</script>

<button type="button" style="width: 80px; height: 32px">{outsideButton}</button>
<Drawer.Root bind:this={root} bind:open {...rootProps}>
	<Drawer.Trigger style="width: 80px; height: 32px" {...triggerProps}>Open</Drawer.Trigger>
	<Drawer.Portal {...portalProps}>
		{#if backdropProps}<Drawer.Backdrop data-testid="backdrop" {...backdropProps} />{/if}
		<Drawer.Viewport data-testid="viewport" {...viewportProps}>
			<Drawer.Popup data-testid="popup" style="position: relative" {...popupProps}>
				<Drawer.Title>{title}</Drawer.Title>
				<Drawer.Description>{description}</Drawer.Description>
				<Drawer.Close>{close}</Drawer.Close>
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
