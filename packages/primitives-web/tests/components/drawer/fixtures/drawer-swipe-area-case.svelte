<!--
  DrawerSwipeArea.test.tsx's trees: a drawer with a SwipeArea and (`withPopup`) a Portal with a
  Backdrop, a Viewport and a Popup (`popupStyle`, or a 100px square with `sized`); `provider`
  wraps it in a Drawer.Provider with a Drawer.Indent. `disabled` is a prop so a test can turn the
  swipe area off mid-gesture. `swipeAreaId` is its `id`; `onStore` receives the drawer's dialog
  store. `outside` renders an "Outside" button or a fixed 100px "outside-target" strip before the
  drawer; `swipeAreaStyle`, `popupClass` and `popupProps` go to those parts, and `withClose` puts
  a Drawer.Close in the popup.
-->
<script lang="ts">
	import type { DialogStore } from "@sohedra/primitives-core/dialog";

	import type {
		DrawerPopupProps,
		DrawerRootChangeEventDetails,
		DrawerRootProps,
		DrawerSwipeDirection,
	} from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	import StoreProbe from "./drawer-store-probe.svelte";

	let {
		rootProps = {},
		onOpenChange,
		swipeDirection,
		disabled = false,
		withPopup = true,
		provider = false,
		popupStyle,
		swipeAreaId,
		onStore,
		outside,
		swipeAreaStyle,
		popupClass,
		popupProps = {},
		withClose = false,
	}: {
		rootProps?: Partial<DrawerRootProps>;
		onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
		swipeDirection?: DrawerSwipeDirection;
		disabled?: boolean;
		withPopup?: boolean;
		provider?: boolean;
		popupStyle?: string;
		swipeAreaId?: string;
		onStore?: (store: DialogStore<unknown, WebTypes>) => void;
		outside?: "button" | "target";
		swipeAreaStyle?: string;
		popupClass?: string;
		popupProps?: Partial<DrawerPopupProps>;
		withClose?: boolean;
	} = $props();
</script>

{#snippet drawer()}
	<Drawer.Root {onOpenChange} {...rootProps}>
		{#if onStore}<StoreProbe {onStore} />{/if}
		<Drawer.SwipeArea
			data-testid="swipe-area"
			id={swipeAreaId}
			style={swipeAreaStyle}
			{swipeDirection}
			{disabled}
		/>
		{#if withPopup}
			<Drawer.Portal>
				<Drawer.Backdrop data-testid="backdrop" />
				<Drawer.Viewport>
					<Drawer.Popup data-testid="popup" class={popupClass} style={popupStyle} {...popupProps}>
						{#if withClose}<Drawer.Close>Close</Drawer.Close>{:else}Drawer{/if}
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		{/if}
	</Drawer.Root>
{/snippet}

{#if outside === "button"}
	<button type="button">Outside</button>
{:else if outside === "target"}
	<div
		data-testid="outside-target"
		style="position: fixed; top: 0; left: 0; width: 100%; height: 100px"
	></div>
{/if}

{#if provider}
	<Drawer.Provider>
		<Drawer.Indent data-testid="indent" />
		{@render drawer()}
	</Drawer.Provider>
{:else}
	{@render drawer()}
{/if}
