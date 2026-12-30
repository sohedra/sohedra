<!--
  @component
  Positions the menu against the trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuPortalContext, MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import { isMenuTriggerPress } from "./menu-press.js";
	import type { MenuPositionerProps } from "./menu-types.js";

	// 1. Props
	let {
		side,
		align,
		sideOffset,
		alignOffset,
		arrowPadding,
		collisionAvoidance,
		ref = $bindable(null),
		...rest
	}: MenuPositionerProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const menu = MenuRootContext.get("Menu.Positioner");
	const portal = MenuPortalContext.get("Menu.Positioner");
	const contextMenu = ContextMenuRootContext.getOr(null);
	const rules = $derived(menu.parentRules);

	// 4. Own wiring
	// A context menu's own menu opens at the place it was opened at.
	const atPoint = $derived(rules.atPointer ? contextMenu : null);
	const resolvedAlign = $derived(align ?? rules.defaultAlign);
	const pointOffsets = $derived(rules.pointerOffsets(side, resolvedAlign));
	// The user's placement over the menu's defaults.
	const user = $derived({
		...rest,
		side: side ?? rules.defaultSide,
		align: resolvedAlign,
		sideOffset: sideOffset ?? pointOffsets?.side,
		alignOffset: alignOffset ?? pointOffsets?.align,
		arrowPadding: rules.arrowPadding(arrowPadding),
		collisionAvoidance: collisionAvoidance ?? {
			fallbackAxisSide: rules.submenu ? ("end" as const) : ("none" as const),
		},
	});
	// There, the popup shifts into view instead of flipping, unless flipping is asked for.
	const shift = $derived(atPoint ? { crossAxis: collisionAvoidance?.side !== "flip" } : undefined);
</script>

<!-- It covers the page once the press that opened the menu is over: that ends on the trigger. -->
<AnchoredPositioner
	bind:ref
	popup={menu.popup}
	nodeId={sohedraId(uid)}
	context={MenuPositionerContext}
	state={(positioner) => menu.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	backdrop={menu.internalBackdropMounted && !isMenuTriggerPress(menu)}
	join={(nodeId) => menu.joinPopupTree(nodeId)}
	defaultAnchor={atPoint?.anchor}
	{shift}
	lazyFlip={menu.filter ? "placement" : false}
	{user}
/>
