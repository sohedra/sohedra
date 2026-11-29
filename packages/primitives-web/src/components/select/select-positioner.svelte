<!--
  @component
  Positions the select popup. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { CollisionAvoidance } from "@sohedra/primitives-core/foundation/position";

	// A dropdown flips to the other side, never along the other axis.
	const DROPDOWN_COLLISION_AVOIDANCE: CollisionAvoidance = { fallbackAxisSide: "none" };
</script>

<script lang="ts">
	import { REASONS, sohedraId, watch } from "@sohedra/primitives-core/foundation/kernel";
	import { POPUP_BEHAVIOR } from "@sohedra/primitives-core/foundation/popup";
	import { initialPosition, PositionerStore } from "@sohedra/primitives-core/foundation/position";
	import { untrack } from "svelte";

	import { observeOrder } from "../../foundation/collection/index.js";
	import { INERT_MARKER } from "../../foundation/focus/index.js";
	import {
		attachClaim,
		attachmentProps,
		attachRef,
		DirectionContext,
		fallbackEvent,
		LTR,
		mergeStyles,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { PopupNodeContext, popupStateMapping } from "../../foundation/popup/index.js";
	import {
		selfPlacedPositionerStyle,
		useAnchoredScrollLock,
		usePositioner,
	} from "../../foundation/position/index.js";
	import { DISABLED_TRANSITIONS_STYLE } from "../../foundation/presence/index.js";
	import { SelectPositionerContext, SelectRootContext } from "./select-context.js";
	import type { SelectPositionerProps } from "./select-types.js";

	// 1. Props
	let {
		anchor,
		positionMethod,
		side,
		align,
		sideOffset,
		alignOffset,
		collisionBoundary = "clipping-ancestors",
		collisionPadding,
		arrowPadding,
		sticky,
		disableAnchorTracking,
		collisionAvoidance,
		alignItemWithTrigger = true,
		ref = $bindable(null),
		...rest
	}: SelectPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Positioner");
	const direction = DirectionContext.getOr(LTR);
	const parentNodeId = PopupNodeContext.getOr(null);
	// This Positioner is the popup's node in the popup tree; popups nested in it are its children.
	const nodeId = sohedraId(uid);
	PopupNodeContext.set(nodeId);

	const rtl = $derived(direction.direction === "rtl");
	// The position state the Popup, the Arrow and the scroll arrows read.
	const positioner = new PositionerStore<WebTypes>(() => ({ keepMounted: true }), {
		initial: untrack(() =>
			initialPosition({
				side: side ?? POPUP_BEHAVIOR.select.side,
				align: align ?? "center",
				rtl,
			}),
		),
		popup: select,
	});
	positioner.connect();
	SelectPositionerContext.set(positioner);

	// 3. Shared behaviours
	// Positions the popup against the trigger, unless the selected item is aligned with it (the
	// Popup then places the Positioner).
	const position = usePositioner(
		positioner,
		() => ({
			anchor: anchor ?? select.triggerElement,
			positionMethod,
			side: side ?? POPUP_BEHAVIOR.select.side,
			align: align ?? "center",
			sideOffset,
			alignOffset,
			collisionBoundary,
			collisionPadding,
			arrowPadding,
			sticky,
			disableAnchorTracking: disableAnchorTracking ?? select.alignItemWithTriggerActive,
			collisionAvoidance: collisionAvoidance ?? DROPDOWN_COLLISION_AVOIDANCE,
			keepMounted: true,
			rtl,
			inert: select.positionerIgnoresPointer,
		}),
		{ popup: select },
	);
	useAnchoredScrollLock(() => ({
		enabled: select.anchoredScrollLockEnabled,
		touchOpen: select.openMethod === "touch",
		positionerElement: select.positionerElement as HTMLElement | null,
		triggerElement: select.triggerElement as HTMLElement | null,
	}));

	// 4. Own wiring
	// The popup's node is in the popup tree while its Positioner is mounted.
	$effect(() => select.joinPopupTree(nodeId, parentNodeId));
	// The items keep their order when they move without remounting.
	select.collection.connectOrder(observeOrder);
	// The registered items changed: core decides whether the value is reconciled with them, and an
	// open aligned popup is then measured afresh.
	watch(
		() => select.collection.entries,
		(entries) => {
			const reconciled = select.selection.itemsRendered(entries.length, fallbackEvent());
			if (reconciled && select.open && select.alignItemWithTriggerActive) {
				select.hideScrollArrows();
				(select.positionerElement as HTMLElement | null)?.style.setProperty("height", "");
				(select.popupElement as HTMLElement | null)?.style.setProperty("height", "");
			}
		},
	);

	// The popup reads this Positioner's measured state while its element is in the document.
	const own = attachmentProps(
		attachRef<HTMLElement>(
			(element) => select.setPositionerElement(element),
			() => select.positionerElement as HTMLElement | null,
		),
		attachClaim(
			(token, value: PositionerStore<WebTypes>) => select.positionerClaim.claim(token, value),
			() => positioner,
		),
	);
	// The select aligns its selected item with the trigger while this Positioner is mounted and
	// asks for it; claimed after the parts inside first ran, so the Popup's first pass is unaligned.
	$effect(() => select.alignItemWithTriggerClaim.claim({}, alignItemWithTrigger));

	// Fixed and placed by the Popup while aligned, else positioned; no transitions on the first
	// frame.
	const style = $derived(
		mergeStyles(
			select.alignItemWithTriggerActive
				? selfPlacedPositionerStyle(positioner.position, select.positionerIgnoresPointer)
				: position.style,
			select.transitionStatus === "starting" ? DISABLED_TRANSITIONS_STYLE : undefined,
		),
	);
</script>

{#if select.internalBackdropMounted}
	<!-- The internal backdrop of a modal select, with the trigger cut out so it stays pressable. -->
	<div
		role="presentation"
		{...{ [INERT_MARKER]: "" }}
		inert={!select.open}
		style={position.backdropStyle}
	></div>
{/if}
<Part
	tag="div"
	bind:ref
	state={select.positionerState(positioner)}
	attrs={popupStateMapping}
	role="presentation"
	hidden={!select.mounted}
	inert={select.positionerInert}
	{style}
	{...own}
	{...position.props}
	user={rest}
/>
