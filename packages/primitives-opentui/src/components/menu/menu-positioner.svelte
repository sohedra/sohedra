<!--
  @component
  Positions the menu against the trigger. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuPortalContext, MenuPositionerContext, MenuRootContext } from "./menu-context.js";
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
	// The user's placement over the menu's defaults.
	const user = $derived({
		...rest,
		side: side ?? rules.defaultSide,
		align: align ?? rules.defaultAlign,
		sideOffset,
		alignOffset,
		arrowPadding: rules.arrowPadding(arrowPadding),
		collisionAvoidance: collisionAvoidance ?? {
			fallbackAxisSide: rules.submenu ? ("end" as const) : ("none" as const),
		},
	});
	// There, the popup shifts into view instead of flipping, unless flipping is asked for.
	const shift = $derived(atPoint ? { crossAxis: collisionAvoidance?.side !== "flip" } : undefined);
	// A press on the backdrop closes the menu alone: a popup around it doesn't take it as outside itself.
	const claimPress = (event: MouseEvent) =>
		menu.popup.dismiss.claimPress(event, menu.popup.positionerElement);
</script>

<AnchoredPositioner
	bind:ref
	popup={menu.popup}
	nodeId={sohedraId(uid)}
	context={MenuPositionerContext}
	state={(positioner) => menu.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	capsHeight
	backdrop={menu.internalBackdropMounted}
	backdropCutout={rules.backdropCutout(menu.popup.activeTriggerElement)}
	onBackdropPress={claimPress}
	join={(nodeId) => menu.joinPopupTree(nodeId)}
	defaultAnchor={atPoint && { cursorBox: { ...atPoint.anchor, width: 1, height: 1 } }}
	{shift}
	lazyFlip={menu.filter ? "placement" : false}
	{user}
/>
