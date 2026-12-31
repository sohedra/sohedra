<!--
  The trees: an open drawer (`open` bindable) with a Backdrop, a Viewport and a Popup whose content
  `content` picks: "text" (selectable), "content", "button", "swipe-ignore", or "combobox" (an open
  Combobox whose 40px list scrolls ten items), among others.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import { Combobox } from "#lib/components/combobox/index.js";
	import type {
		DrawerRootChangeEventDetails,
		DrawerRootProps,
	} from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";
	import { Slider } from "#lib/components/slider/index.js";

	import NestedProgressControl from "./drawer-nested-progress-control.svelte";
	import ProviderControls from "./drawer-provider-controls.svelte";

	let {
		open = $bindable(true),
		content = "text",
		rootProps = {},
		onOpenChange,
		onScrollTouchMove,
		ignoreValue = "",
		outsideText = false,
		provider = false,
		providerControls = false,
		keepMounted = false,
		popupStyle,
		viewportStyle,
		showPopup = true,
		showViewport = true,
		popupWrapperStyle,
		pageHeight,
		body,
		childRootProps = {},
		childViewportStyle,
		childPopupStyle,
		childOpen = true,
		childKeepMounted = false,
		nestedProgressControl = false,
	}: {
		open?: boolean;
		content?:
			| "text"
			| "content"
			| "button"
			| "swipe-ignore"
			| "scroll-y"
			| "scroll-x"
			| "range"
			| "slider"
			| "combobox"
			| "nested"
			| "body"
			| "content-body"
			| "portaled";
		rootProps?: Partial<DrawerRootProps>;
		onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
		onScrollTouchMove?: (event: TouchEvent) => void;
		ignoreValue?: string;
		outsideText?: boolean;
		provider?: boolean;
		providerControls?: boolean;
		keepMounted?: boolean;
		popupStyle?: string;
		viewportStyle?: string;
		showPopup?: boolean;
		showViewport?: boolean;
		popupWrapperStyle?: string;
		pageHeight?: number;
		body?: Snippet;
		childRootProps?: Partial<DrawerRootProps>;
		childViewportStyle?: string;
		childPopupStyle?: string;
		childOpen?: boolean;
		childKeepMounted?: boolean;
		nestedProgressControl?: boolean;
	} = $props();

	const COMBOBOX_ITEMS = [
		"Apple",
		"Banana",
		"Cherry",
		"Date",
		"Elderberry",
		"Fig",
		"Grape",
		"Honeydew",
		"Kiwi",
		"Lime",
	];

	/** Moves the node into a container appended to the body. */
	function portal(node: HTMLElement) {
		const container = document.createElement("div");
		document.body.append(container);
		container.append(node);
		return () => {
			node.remove();
			container.remove();
		};
	}
</script>

{#snippet popupContent()}
	{#if content === "text"}
		<Drawer.Content><span data-testid="text">Selectable</span></Drawer.Content>
	{:else if content === "content"}
		<Drawer.Content data-testid="content">Content</Drawer.Content>
	{:else if content === "button"}
		<button type="button" data-testid="button">Action</button>
	{:else if content === "swipe-ignore"}
		<button type="button" data-testid="button" data-sohedra-swipe-ignore={ignoreValue}>
			Action
		</button>
	{:else if content === "scroll-y"}
		<div
			data-testid="scroll"
			role="region"
			aria-label="Scrollable content"
			ontouchmove={onScrollTouchMove}
			style="overflow-y: auto; max-height: 40px"
		>
			<div style="height: 120px">Scrollable content</div>
		</div>
	{:else if content === "scroll-x"}
		<div data-testid="scroll" style="overflow-x: auto; max-width: 40px">
			<div style="width: 120px; height: 20px">Scrollable content</div>
		</div>
	{:else if content === "range"}
		<input type="range" data-testid="range" />
	{:else if content === "slider"}
		<Slider.Root defaultValue={50}>
			<Slider.Control>
				<Slider.Track>
					<Slider.Indicator />
					<Slider.Thumb />
				</Slider.Track>
			</Slider.Control>
		</Slider.Root>
	{:else if content === "combobox"}
		<Drawer.Content>
			<Combobox.Root defaultOpen items={COMBOBOX_ITEMS}>
				<Combobox.Input />
				<Combobox.Portal>
					<Combobox.Positioner>
						<Combobox.Popup>
							<Combobox.List style="max-height: 40px; overflow: auto">
								<Combobox.Collection>
									{#snippet children(item: string)}
										<Combobox.Item value={item}>{item}</Combobox.Item>
									{/snippet}
								</Combobox.Collection>
							</Combobox.List>
						</Combobox.Popup>
					</Combobox.Positioner>
				</Combobox.Portal>
			</Combobox.Root>
		</Drawer.Content>
	{:else if content === "body"}
		{@render body?.()}
	{:else if content === "content-body"}
		<Drawer.Content>{@render body?.()}</Drawer.Content>
	{:else if content === "portaled"}
		<Drawer.Content>Content</Drawer.Content>
		<div data-testid="portaled-popup" {@attach portal}>Portaled popup</div>
	{:else}
		<Drawer.Root open={childOpen} swipeDirection="down" {...childRootProps}>
			<Drawer.Portal keepMounted={childKeepMounted}>
				<Drawer.Viewport data-testid="child-viewport" style={childViewportStyle}>
					<Drawer.Popup data-testid="child-popup" style={childPopupStyle}>
						<button type="button" data-testid="child-button">Action</button>
						{#if nestedProgressControl}<NestedProgressControl />{/if}
					</Drawer.Popup>
				</Drawer.Viewport>
			</Drawer.Portal>
		</Drawer.Root>
	{/if}
{/snippet}

{#snippet popup()}
	{#if showPopup}
		<Drawer.Popup data-testid="popup" style={popupStyle}>
			{#if providerControls}<ProviderControls />{/if}
			{@render popupContent()}
		</Drawer.Popup>
	{/if}
{/snippet}

{#snippet drawer()}
	<Drawer.Root bind:open {onOpenChange} {...rootProps}>
		<Drawer.Portal {keepMounted}>
			<Drawer.Backdrop data-testid="backdrop" />
			{#if showViewport}
				<Drawer.Viewport data-testid="viewport" style={viewportStyle}>
					{#if popupWrapperStyle}
						<div data-testid="popup-wrapper" style={popupWrapperStyle}>{@render popup()}</div>
					{:else}
						{@render popup()}
					{/if}
				</Drawer.Viewport>
			{/if}
		</Drawer.Portal>
	</Drawer.Root>
{/snippet}

{#if outsideText}<span data-testid="outside-text">Outside selection</span>{/if}
{#if pageHeight}<div style="height: {pageHeight}px"></div>{/if}
{#if provider}
	<Drawer.Provider>
		<Drawer.Indent data-testid="indent">{@render drawer()}</Drawer.Indent>
	</Drawer.Provider>
{:else}
	{@render drawer()}
{/if}
