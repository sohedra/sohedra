<!--
  The Drawer.Root test cases in one component: a Drawer with a Trigger, a Portal, an
  optional Backdrop, a Viewport and a Popup with a Close. `open` and `snapPoint` are bindable (the
  React cases' `useState` pairs); `rejectClose` keeps a controlled drawer open (React's
  `open={true}` with an `onOpenChange` that ignores closes is a function binding that declines
  the write), `cancelClose` cancels every close and `cancelSwipeClose` a swipe's. The active snap
  point renders in `active-snap`.
-->
<script lang="ts">
	import type { Snippet } from "svelte";

	import type {
		DrawerRootChangeEventDetails,
		DrawerRootProps,
		DrawerSnapPoint,
	} from "#lib/components/drawer/drawer-types.js";
	import { Drawer } from "#lib/components/drawer/index.js";

	let {
		open = $bindable(true),
		snapPoint = $bindable(),
		rootProps = {},
		onOpenChange,
		rejectClose = false,
		cancelClose = false,
		cancelSwipeClose = false,
		includeTrigger = false,
		includeBackdrop = false,
		keepMounted = false,
		viewportStyle,
		popupStyle,
		popupProps = {},
		children,
	}: {
		open?: boolean;
		snapPoint?: DrawerSnapPoint | null;
		rootProps?: Partial<DrawerRootProps>;
		onOpenChange?: (open: boolean, details: DrawerRootChangeEventDetails) => void;
		rejectClose?: boolean;
		cancelClose?: boolean;
		cancelSwipeClose?: boolean;
		includeTrigger?: boolean;
		includeBackdrop?: boolean;
		keepMounted?: boolean;
		viewportStyle?: string;
		popupStyle?: string;
		popupProps?: Record<string, unknown>;
		children?: Snippet;
	} = $props();

	function handleOpenChange(next: boolean, details: DrawerRootChangeEventDetails) {
		onOpenChange?.(next, details);
		if (!next && (cancelClose || (cancelSwipeClose && details.reason === "swipe"))) {
			details.cancel();
			return;
		}
	}

	// A controlled drawer whose owner keeps it open declines the write.
	const getOpen = () => (rejectClose ? true : open);
	const setOpen = (next: boolean) => {
		if (!rejectClose) {
			open = next;
		}
	};
</script>

<output data-testid="active-snap">{String(snapPoint)}</output>
<Drawer.Root
	bind:open={getOpen, setOpen}
	bind:snapPoint
	onOpenChange={handleOpenChange}
	{...rootProps}
>
	{#if includeTrigger}<Drawer.Trigger data-testid="trigger">Open</Drawer.Trigger>{/if}
	<Drawer.Portal {keepMounted}>
		{#if includeBackdrop}<Drawer.Backdrop data-testid="backdrop" />{/if}
		<Drawer.Viewport data-testid="viewport" style={viewportStyle}>
			<Drawer.Popup data-testid="popup" style={popupStyle} {...popupProps}>
				{#if children}
					{@render children()}
				{:else}
					Drawer
					<Drawer.Close data-testid="close">Close</Drawer.Close>
				{/if}
			</Drawer.Popup>
		</Drawer.Viewport>
	</Drawer.Portal>
</Drawer.Root>
