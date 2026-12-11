<!--
  @component
  The popover's container, placed against its trigger, with an optional arrow. Renders a `<view>`
  element in a layer above the page: inside the page, Lynx clips its width and paints over it.
-->
<script lang="ts">
	import { mount, unmount } from "@sohedra/lynx";
	import type { LynxNode } from "@sohedra/lynx/elements";
	import {
		initialPosition,
		PositionerStore,
		samePosition,
		type PhysicalSide,
	} from "@sohedra/primitives-core/foundation/position";
	import { getAllContexts, untrack, type Snippet } from "svelte";

	import { keepLayout, layout, page } from "../../foundation/kernel/index.js";
	import { PortalLayer } from "../../foundation/portal/index.js";
	import { place } from "../../foundation/position/index.js";
	import { PopoverRootContext, PopupNodeContext } from "./popover-context.js";

	// 1. Props
	let {
		side = "bottom",
		arrow = false,
		children,
	}: { side?: PhysicalSide; arrow?: boolean; children: Snippet } = $props();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Popup").popup;
	const parentNode = PopupNodeContext.current() ?? null;
	const uid = $props.id();
	const nodeId = `node-${uid}`;
	PopupNodeContext.set(nodeId);

	const positioner = new PositionerStore(() => ({ keepMounted: false }), {
		initial: untrack(() => initialPosition({ side, align: "center", rtl: false })),
		popup,
	});
	positioner.connect();

	// 4. Own wiring
	let element: LynxNode | null = $state.raw(null);
	let arrowElement: LynxNode | null = $state.raw(null);
	let contentElement: LynxNode | null = $state.raw(null);

	// While mounted, the popup is drawn in its layer, with this component's contexts.
	const contexts = getAllContexts();
	$effect(() => {
		if (!popup.mounted) return;
		const layer = mount(PortalLayer, { props: { children: body }, context: contexts });
		return () => unmount(layer);
	});

	// The popup is a node of the popup tree while it is mounted.
	$effect(() => {
		if (!popup.mounted) return;
		return popup.joinPopupTree(nodeId, parentNode);
	});

	// The content's size, as Lynx last reported it: moving the popup reports its content again, at a
	// new place but the same size, which must not place it again.
	const contentSize = $derived.by(() => {
		const box = contentElement ? layout.get(contentElement) : undefined;
		return box ? `${box.width}x${box.height}` : undefined;
	});

	// The popup's position, kept in step with the anchor, the page's scrolling and the arrow's size.
	$effect(() => {
		if (!popup.mounted || !popup.anchorElement || !element || contentSize === undefined) return;
		// Placed again when the anchor reports a new box, the page scrolls, or the arrow changes size.
		void page.scrolls;
		void layout.get(popup.anchorElement);
		if (arrowElement) {
			// The arrow's size moves the popup.
			void layout.get(arrowElement);
		}
		// A new side places it again, even while a placement runs and reads none.
		void side;
		placeSoon();
	});

	// One placement at a time: Lynx answers each measurement in turn, so a placement per scroll event
	// would queue them faster than they come back. A change while one runs places once more after it.
	let placing = false;
	let again = false;
	async function placeSoon(): Promise<void> {
		if (placing) {
			again = true;
			return;
		}
		placing = true;
		try {
			do {
				again = false;
				const anchor = popup.anchorElement;
				if (!popup.mounted || !anchor || !element) return;
				const next = await place({
					anchor,
					floating: element,
					arrow: arrowElement,
					side,
					align: "center",
				});
				// The overlay starts at the screen's origin, so the popup takes screen coordinates.
				if (next && popup.mounted && !samePosition(positioner.position, next)) {
					positioner.setPosition(next);
				}
			} while (again);
		} finally {
			placing = false;
		}
	}

	const position = $derived(positioner.position);
	const style = $derived(
		`left: ${position.x}px; top: ${position.y}px; opacity: ${position.isPositioned ? 1 : 0};`,
	);
	const arrowStyle = $derived(
		position.arrow
			? `left: ${position.arrow.x ?? 0}px; top: ${position.physicalSide === "bottom" ? -6 : ""}px;`
			: "",
	);
</script>

{#snippet body()}
	<view
		class="popup"
		event-through={false}
		{style}
		{@attach (node) => {
			element = node;
			popup.setPositionerElement(node);
			popup.setPopupElement(node);
			return () => {
				element = null;
				popup.setPositionerElement(null);
				popup.setPopupElement(null);
			};
		}}
	>
		{#if arrow}
			<view
				class="arrow"
				style={arrowStyle}
				onlayoutchange={keepLayout}
				{@attach (node) => {
					arrowElement = node;
					return () => (arrowElement = null);
				}}
			></view>
		{/if}
		<view
			class="content"
			onlayoutchange={keepLayout}
			{@attach (node) => {
				contentElement = node;
				return () => (contentElement = null);
			}}>{@render children()}</view
		>
	</view>
{/snippet}

<style>
	.popup {
		position: absolute;
		width: max-content;
		overflow: visible;
	}
	.content {
		overflow: visible;
	}
	.arrow {
		position: absolute;
	}
</style>
