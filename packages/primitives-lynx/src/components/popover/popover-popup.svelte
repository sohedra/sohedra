<!--
  @component
  The popover's container, placed against its trigger, with an optional arrow. Renders a `<view>`
  element in a layer above the page: inside the page, Lynx clips its width and paints over it.
-->
<script lang="ts" module>
	import type { PhysicalSide } from "@sohedra/primitives-core/foundation/position";

	/** The popup's edge that faces the anchor, for each side it is placed on. */
	const FACING_EDGE: Record<PhysicalSide, PhysicalSide> = {
		top: "bottom",
		bottom: "top",
		left: "right",
		right: "left",
	};
</script>

<script lang="ts">
	import { mount, unmount } from "@sohedra/lynx";
	import type { LynxNode } from "@sohedra/lynx/elements";
	import {
		initialPosition,
		place,
		POSITIONER_DEFAULTS,
		PositionerStore,
		samePosition,
		type Side,
	} from "@sohedra/primitives-core/foundation/position";
	import { getAllContexts, untrack, type Snippet } from "svelte";

	import { DirectionContext, keepLayout } from "../../foundation/kernel/index.js";
	import { PortalPopup } from "../../foundation/portal/index.js";
	import { positionFacts, positionMeasure } from "../../foundation/position/index.js";
	import { PopoverRootContext, PopupNodeContext } from "./popover-context.js";

	// 1. Props
	let {
		side = "bottom",
		arrow = false,
		children,
	}: { side?: Side; arrow?: boolean; children: Snippet } = $props();

	// 2. Store and context
	const popup = PopoverRootContext.get("Popover.Popup").popup;
	const parentNode = PopupNodeContext.current() ?? null;
	const uid = $props.id();
	const nodeId = `node-${uid}`;
	PopupNodeContext.set(nodeId);
	const direction = DirectionContext.current();
	const rtl = $derived(direction.direction === "rtl");

	const positioner = new PositionerStore(() => ({ keepMounted: false }), {
		initial: untrack(() => initialPosition({ side, align: "center", rtl })),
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
		const layer = mount(PortalPopup, { props: { children: body }, context: contexts });
		return () => unmount(layer);
	});

	// The popup is a node of the popup tree while it is mounted.
	$effect(() => {
		if (!popup.mounted) return;
		return popup.joinPopupTree(nodeId, parentNode);
	});

	// What Lynx reported that the position depends on, compared by value: the content reported again
	// at a new place but the same size gives the same facts.
	const facts = $derived(
		popup.anchorElement && contentElement
			? positionFacts(popup.anchorElement, contentElement, arrowElement)
			: null,
	);

	// The popup's position, kept in step with those facts, the side asked for and the text direction.
	$effect(() => {
		if (!popup.mounted || !element || facts === null) return;
		const [requestedSide, requestedRtl] = [side, rtl];
		// What a placement reads as it starts (the boxes Lynx reported, the page) is not kept in step.
		untrack(() => placeSoon(requestedSide, requestedRtl));
	});

	// One placement at a time: Lynx answers each measurement in turn, so a placement per scroll event
	// would queue them faster than they come back. A change while one runs places once more after it.
	let placing = false;
	let again = false;
	async function placeSoon(requestedSide: Side, requestedRtl: boolean): Promise<void> {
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
				const placed = await place(
					{
						...POSITIONER_DEFAULTS,
						side: requestedSide,
						rtl: requestedRtl,
						anchor,
						floating: element,
						strategy: "absolute",
					},
					positionMeasure(arrowElement),
				).catch(() => null);
				// The overlay starts at the screen's origin, so the popup takes screen coordinates.
				if (placed && popup.mounted && !samePosition(positioner.position, placed.position)) {
					positioner.setPosition(placed.position);
				}
				requestedSide = side;
				requestedRtl = rtl;
			} while (again);
		} finally {
			placing = false;
		}
	}

	const position = $derived(positioner.position);
	const style = $derived(
		`left: ${position.x}px; top: ${position.y}px; opacity: ${position.isPositioned ? 1 : 0};`,
	);
	// The arrow sits along the edge that faces the anchor, half past it.
	const arrowStyle = $derived.by(() => {
		const { arrow, physicalSide } = position;
		if (!arrow) return "";
		const along = arrow.x == null ? `top: ${arrow.y ?? 0}px` : `left: ${arrow.x}px`;
		return `${along}; ${FACING_EDGE[physicalSide]}: -6px;`;
	});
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
