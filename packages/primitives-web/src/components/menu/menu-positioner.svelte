<!--
  @component
  Positions the menu popup against the trigger. Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { popupStateMapping } from "../../foundation/popup/index.js";
	import { AnchoredPositioner } from "../../foundation/position/index.js";
	import { ContextMenuRootContext } from "../context-menu/context-menu-context.js";
	import { MenuPortalContext, MenuPositionerContext, MenuRootContext } from "./menu-context.js";
	import type { MenuPositionerProps } from "./menu-types.js";

	// 1. Props
	let {
		anchor,
		positionMethod,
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
	// A context menu's own menu opens at the point it was opened at, as a virtual element.
	const atPointer = $derived(rules.atPointer && contextMenu !== null);
	const pointerAnchor = $derived.by(() => {
		if (!atPointer || contextMenu === null) {
			return undefined;
		}
		const rect = contextMenu.anchor;
		return { getBoundingClientRect: () => DOMRect.fromRect(rect) };
	});
	const resolvedAlign = $derived(align ?? rules.defaultAlign);
	const pointerOffsets = $derived(rules.pointerOffsets(side, resolvedAlign));
	const resolvedCollisionAvoidance = $derived(
		collisionAvoidance ??
			(rules.submenu
				? { fallbackAxisSide: "end" as const }
				: { fallbackAxisSide: "none" as const }),
	);
	// The user's placement over the menu's defaults: a submenu beside its trigger, every menu of a
	// context menu fixed at the pointer.
	const user = $derived({
		...rest,
		anchor: anchor ?? pointerAnchor,
		positionMethod: rules.fixedPosition ? ("fixed" as const) : positionMethod,
		side: side ?? rules.defaultSide,
		align: resolvedAlign,
		sideOffset: sideOffset ?? pointerOffsets?.side,
		alignOffset: alignOffset ?? pointerOffsets?.align,
		arrowPadding: rules.arrowPadding(arrowPadding),
		collisionAvoidance: resolvedCollisionAvoidance,
	});
	// At the pointer, the popup shifts within the layout viewport instead of flipping, unless
	// flipping is asked for.
	const shift = $derived(
		atPointer
			? {
					crossAxis: resolvedCollisionAvoidance.side !== "flip",
					rootBoundary: "layoutViewport" as const,
				}
			: undefined,
	);
</script>

<AnchoredPositioner
	bind:ref
	popup={menu.popup}
	nodeId={sohedraId(uid)}
	context={MenuPositionerContext}
	state={(positioner) => menu.positionerState(positioner)}
	keepMounted={portal.keepMounted}
	attrs={popupStateMapping}
	backdrop={menu.internalBackdropMounted}
	backdropCutout={rules.backdropCutout(menu.popup.activeTriggerElement)}
	backdropRef={contextMenu?.setInternalBackdrop}
	join={(nodeId) => menu.joinPopupTree(nodeId)}
	{shift}
	lazyFlip={menu.filter ? "placement" : false}
	{user}
/>
