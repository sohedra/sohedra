<!--
  @component
  Positions the navigation menu against the currently active trigger. Renders a `<div>` element.
-->
<script lang="ts">
	import { mergeStyles } from "@sohedra/primitives-core/foundation/kernel";
	import { initialPosition, PositionerStore } from "@sohedra/primitives-core/foundation/position";
	import { PositionerInstant } from "@sohedra/primitives-core/navigation-menu";
	import { flushSync, untrack } from "svelte";
	import { on } from "svelte/events";

	import {
		attachClaim,
		attachRef,
		DirectionContext,
		disableFocusInside,
		enableFocusInside,
		isOutsideEvent,
		ownerWindow,
		Part,
		webScheduler,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { popupStateMapping } from "../../foundation/popup/index.js";
	import {
		usePositioner,
		PopupLayoutContext,
		PopupLayoutStore,
	} from "../../foundation/position/index.js";
	import { DISABLED_TRANSITIONS_STYLE } from "../../foundation/presence/index.js";
	import {
		NavigationMenuPortalContext,
		NavigationMenuPositionerContext,
		NavigationMenuRootContext,
	} from "./navigation-menu-context.js";
	import { useNavigationMenuSizing } from "./navigation-menu-sizing.svelte.js";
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
	const direction = DirectionContext.current();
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
		webScheduler,
	);
	const state: NavigationMenuPositionerState = $derived(
		store.positionerState(positioner, instant.instant),
	);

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
	// The size variables of this Positioner and the popup inside it.
	useNavigationMenuSizing(store);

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
		const offFocusIn = on(node, "focusin", onFocus, { capture: true });
		const offFocusOut = on(node, "focusout", onFocus, { capture: true });
		return () => {
			offFocusIn();
			offFocusOut();
		};
	});

	// While open, an initial opening and each window resize skip the transitions for a moment.
	$effect(() => {
		if (!store.popup.open) {
			return;
		}
		const win = ownerWindow(store.popup.positionerElement as HTMLElement | null);
		untrack(() => instant.opened());
		// `data-instant` must be on the element before the resized layout paints, or it animates.
		return on(win, "resize", () => flushSync(() => instant.resize()));
	});

	// The instant timers never outlive the Positioner.
	$effect(() => instant.dispose);

	// The popup reads this Positioner's measured state while its element is in the document.
	const attachPositionerClaim = attachClaim(
		(token, value: PositionerStore<WebTypes>) => store.popup.claimPositioner(token, value),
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
