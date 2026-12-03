<!--
  @component
  Positions the navigation menu against the currently active trigger. Renders a `<div>` element.
-->
<script lang="ts">
	import { initialPosition, PositionerStore } from "@sohedra/primitives-core/foundation/position";
	import { PositionerInstant } from "@sohedra/primitives-core/navigation-menu";
	import { flushSync, untrack } from "svelte";

	import {
		attachClaim,
		attachRef,
		DirectionContext,
		disableFocusInside,
		enableFocusInside,
		isOutsideEvent,
		LTR,
		mergeStyles,
		ownerWindow,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import {
		PopupLayoutContext,
		PopupLayoutStore,
		popupStateMapping,
	} from "../../foundation/popup/index.js";
	import { usePositioner } from "../../foundation/position/index.js";
	import { DISABLED_TRANSITIONS_STYLE } from "../../foundation/presence/index.js";
	import {
		NavigationMenuPortalContext,
		NavigationMenuPositionerContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import type {
		NavigationMenuPositionerProps,
		NavigationMenuPositionerState,
	} from "./navigation-menu-types.js";

	// 1. Props
	let {
		anchor,
		positionMethod = "absolute",
		side = "bottom",
		align = "center",
		sideOffset = 0,
		alignOffset = 0,
		collisionBoundary = "clipping-ancestors",
		collisionPadding = 5,
		arrowPadding = 5,
		sticky = false,
		disableAnchorTracking = false,
		collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: NavigationMenuPositionerProps = $props();

	// 2. Store and context
	const store = NavigationMenuRootContext.get("NavigationMenu.Positioner");
	const portal = NavigationMenuPortalContext.get("NavigationMenu.Positioner");
	const direction = DirectionContext.getOr(LTR);
	const positioner = new PositionerStore<WebTypes>(() => ({ keepMounted: portal.keepMounted }), {
		initial: untrack(() =>
			initialPosition({ side, align: align ?? "center", rtl: direction.direction === "rtl" }),
		),
		popup: store.popup,
	});
	positioner.connect();
	// The popup places itself from its far edges, so a size change grows away from the anchor.
	const layout = new PopupLayoutStore();
	layout.setAdaptiveOrigin(true);
	NavigationMenuPositionerContext.set(positioner);
	PopupLayoutContext.set(layout);
	const instant = new PositionerInstant(
		untrack(() => store.popup.open),
		store.popup.platform.scheduler,
	);
	const state: NavigationMenuPositionerState = $derived({
		open: store.popup.open,
		side: positioner.side,
		align: positioner.align,
		anchorHidden: positioner.anchorHidden,
		instant: instant.instant,
	});

	// 3. Shared behaviours
	const position = usePositioner(
		positioner,
		() => ({
			layout,
			anchor,
			positionMethod,
			side,
			align,
			sideOffset,
			alignOffset,
			collisionBoundary,
			collisionPadding,
			arrowPadding,
			sticky,
			disableAnchorTracking,
			collisionAvoidance:
				collisionAvoidance ??
				(store.popup.nested ? { fallbackAxisSide: "end" } : { fallbackAxisSide: "none" }),
			shift: { rootBoundary: "layoutViewport" },
			keepMounted: portal.keepMounted,
			rtl: direction.direction === "rtl",
		}),
		{ popup: store.popup },
	);

	// 4. Own wiring
	// The menu's node is in the popup tree while its Positioner is mounted.
	$effect(() => store.popup.joinPopupTree(store.treeNodeId, store.parentNodeId));

	// Focus moving in from outside makes the popup's content focusable; moving out, not again.
	$effect(() => {
		const node = store.popup.positionerElement as HTMLElement | null;
		if (!node) {
			return;
		}
		const onFocus = (event: FocusEvent) => {
			if (isOutsideEvent(event)) {
				(event.type === "focusin" ? enableFocusInside : disableFocusInside)(node);
			}
		};
		node.addEventListener("focusin", onFocus, true);
		node.addEventListener("focusout", onFocus, true);
		return () => {
			node.removeEventListener("focusin", onFocus, true);
			node.removeEventListener("focusout", onFocus, true);
		};
	});

	// While open, an initial opening and each window resize skip the transitions for a moment.
	$effect(() => {
		if (!store.popup.open) {
			return;
		}
		const win = ownerWindow(store.popup.positionerElement as HTMLElement | null);
		untrack(() => instant.opened());
		const onResize = () => flushSync(() => instant.resize());
		win.addEventListener("resize", onResize);
		return () => win.removeEventListener("resize", onResize);
	});

	// The instant timers never outlive the Positioner.
	$effect(() => instant.dispose);

	// The popup reads this Positioner's measured state while its element is in the document.
	const attachPositionerClaim = attachClaim(
		(token, value: PositionerStore<WebTypes>) => store.popup.positionerClaim.claim(token, value),
		() => positioner,
	);
	const attachPositioner = attachRef<HTMLElement>(
		(element) => store.popup.setPositionerElement(element),
		() => store.popup.positionerElement as HTMLElement | null,
	);

	// The positioned style, with no transitions on the first frame.
	const style = $derived(
		mergeStyles(
			position.style,
			store.popup.transitionStatus === "starting" ? DISABLED_TRANSITIONS_STYLE : undefined,
		),
	);
</script>

<Part
	tag="div"
	bind:ref
	{state}
	attrs={popupStateMapping}
	role="presentation"
	hidden={!store.popup.mounted}
	inert={!store.popup.open}
	{style}
	{@attach attachPositioner}
	{@attach attachPositionerClaim}
	{...position.props}
	user={rest}
/>
