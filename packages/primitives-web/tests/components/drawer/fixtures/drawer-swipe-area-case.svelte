<!--
  A drawer with a SwipeArea (in a "scroll" container along `scroller`'s axis) and, with `withPopup`,
  a Portal with a Backdrop, a Viewport and a Popup; `provider` adds a Provider and an Indent.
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
		scroller,
		scrollerDir,
		scrollerStyle = "",
		scrollWidth = 1000,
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
		scroller?: "x" | "y";
		/** The "x" scroller's `dir`, its styles over the default ones, and its content's width. */
		scrollerDir?: "ltr" | "rtl";
		scrollerStyle?: string;
		scrollWidth?: number;
	} = $props();
</script>

{#snippet swipeArea()}
	<Drawer.SwipeArea
		data-testid="swipe-area"
		id={swipeAreaId}
		style={swipeAreaStyle}
		{swipeDirection}
		{disabled}
	/>
{/snippet}

{#snippet drawer()}
	<Drawer.Root {onOpenChange} {...rootProps}>
		{#if onStore}<StoreProbe {onStore} />{/if}
		{#if scroller === "x"}
			<div
				data-testid="scroll"
				dir={scrollerDir}
				style="width: 200px; overflow-x: auto; {scrollerStyle}"
			>
				<div style="width: {scrollWidth}px; flex-shrink: 0">{@render swipeArea()}</div>
			</div>
		{:else if scroller === "y"}
			<div data-testid="scroll" style="height: 200px; overflow-y: auto">
				<div style="height: 1000px">{@render swipeArea()}</div>
			</div>
		{:else}
			{@render swipeArea()}
		{/if}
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
